import groovy.json.JsonOutput

pipeline {
  agent {
    kubernetes {
      defaultContainer 'jnlp'
      yaml """
apiVersion: v1
kind: Pod
spec:
  volumes:
  - name: docker-sock
    hostPath:
      path: /var/run/docker.sock
  containers:
  - name: python
    image: python:3.12-slim
    command: ["sh","-c","cat"]
    tty: true
  - name: helm
    image: alpine/helm:3.15.4
    command: ["sh","-c","cat"]
    tty: true
  - name: docker
    image: docker:27-cli
    command: ["sh","-c","cat"]
    tty: true
    volumeMounts:
    - name: docker-sock
      mountPath: /var/run/docker.sock
"""
    }
  }

  options {
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '20'))
    timeout(time: 30, unit: 'MINUTES')
  }

  environment {
    DOCKERHUB_USER = "shayca6"
    CHART_DIR      = "helm/spotishay"
    BACKEND_DIR    = "backend"
    FRONTEND_DIR   = "frontend"
    EMAIL_TO       = "shayca6@gmail.com"
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
        script {
          env.GIT_SHA_SHORT  = sh(script: "git rev-parse --short=7 HEAD", returnStdout: true).trim()
          env.COMMIT_SUBJECT = sh(script: "git log -1 --pretty=%s", returnStdout: true).trim()
          env.SAFE_BRANCH    = (env.BRANCH_NAME ?: "unknown").replaceAll('[^a-zA-Z0-9_.-]', '-')
          env.IMAGE_TAG      = "feature-${env.SAFE_BRANCH}-${env.BUILD_NUMBER}"

          echo "GIT_SHA_SHORT=${env.GIT_SHA_SHORT}"
          echo "COMMIT_SUBJECT=${env.COMMIT_SUBJECT}"
          echo "IMAGE_TAG=${env.IMAGE_TAG}"
        }
      }
    }

    stage('Unit Tests (pytest)') {
      steps {
        container('python') {
          dir("${env.BACKEND_DIR}") {
            sh '''
              set -e
              python -V
              pip install --no-cache-dir -r requirements.txt
              pytest -q
            '''
          }
        }
      }
    }

    stage('Build Docker Images (no push)') {
      steps {
        container('docker') {
          sh '''
            set -e
            echo "Building images with tag: ${IMAGE_TAG}"
            docker version

            docker build -t ${DOCKERHUB_USER}/spotishay-backend:${IMAGE_TAG} ${BACKEND_DIR}
            docker build -t ${DOCKERHUB_USER}/spotishay-frontend:${IMAGE_TAG} ${FRONTEND_DIR}
          '''
        }
      }
    }

    stage('Helm Lint + Template') {
      steps {
        container('helm') {
          sh '''
            set -e
            helm version
            helm lint ${CHART_DIR}
            helm template test ${CHART_DIR} > /tmp/rendered.yaml
            echo "Rendered manifest lines: $(wc -l < /tmp/rendered.yaml)"
          '''
        }
      }
    }
  }

  post {
    success {
      script {
        catchError(buildResult: 'SUCCESS', stageResult: 'FAILURE') {
          withCredentials([string(credentialsId: 'gitlab-token', variable: 'GITLAB_TOKEN')]) {
            def projectId   = "sela-1119%2Fstudents%2Fshayca6%2Ffinal-project%2Fspotishay-app"
            def targetBranch = "main"
            def mrTitle      = "feat: Merge ${env.BRANCH_NAME} → ${targetBranch}"
            def mrDesc       = "Automated MR created by Jenkins CI\\nBuild: #${env.BUILD_NUMBER}\\nCommit: ${env.GIT_SHA_SHORT}\\n${env.COMMIT_SUBJECT}"

            writeFile file: 'mr_payload.json', text: JsonOutput.toJson([
              source_branch       : env.BRANCH_NAME,
              target_branch       : targetBranch,
              title               : mrTitle,
              description         : mrDesc,
              remove_source_branch: false
            ])

            sh '''
              set -e
              PROJECT_ID="''' + projectId + '''"

              # Step 1: Create MR
              RESPONSE=$(curl -sS -w "\\n%{http_code}" \
                -H "PRIVATE-TOKEN: $GITLAB_TOKEN" \
                -H "Content-Type: application/json" \
                -X POST \
                --data @mr_payload.json \
                "https://gitlab.com/api/v4/projects/${PROJECT_ID}/merge_requests")
              HTTP_CODE=$(echo "$RESPONSE" | tail -1)
              BODY=$(echo "$RESPONSE" | head -1)
              echo "Create MR status: $HTTP_CODE"

              if [ "$HTTP_CODE" -eq 201 ]; then
                MR_IID=$(echo "$BODY" | python3 -c "import json,sys; print(json.load(sys.stdin)['iid'])")
              elif [ "$HTTP_CODE" -eq 409 ]; then
                echo "MR already exists, fetching open MR..."
                MR_IID=$(curl -sS \
                  -H "PRIVATE-TOKEN: $GITLAB_TOKEN" \
                  "https://gitlab.com/api/v4/projects/${PROJECT_ID}/merge_requests?source_branch=$BRANCH_NAME&target_branch=main&state=opened" \
                  | python3 -c "import json,sys; mrs=json.load(sys.stdin); print(mrs[0]['iid'])")
              else
                echo "ERROR: Failed to create MR (HTTP $HTTP_CODE): $BODY"
                exit 1
              fi

              echo "MR IID: $MR_IID"

              # Step 2: Merge the MR
              MERGE_RESPONSE=$(curl -sS -w "\\n%{http_code}" \
                -H "PRIVATE-TOKEN: $GITLAB_TOKEN" \
                -X PUT \
                "https://gitlab.com/api/v4/projects/${PROJECT_ID}/merge_requests/${MR_IID}/merge")
              MERGE_CODE=$(echo "$MERGE_RESPONSE" | tail -1)
              MERGE_BODY=$(echo "$MERGE_RESPONSE" | head -1)
              echo "Merge status: $MERGE_CODE"
              echo "Merge response: $MERGE_BODY"

              if [ "$MERGE_CODE" -ne 200 ]; then
                echo "ERROR: Failed to merge MR (HTTP $MERGE_CODE)"
                exit 1
              fi

              echo "MR merged successfully into main"
            '''
          }
        }
      }
    }

    always {
      script {
        def result = currentBuild.currentResult ?: 'SUCCESS'
        def emoji  = (result == 'SUCCESS') ? '✅' : '❌'

        def msg = """${emoji} FEATURE CI ${result}
Job: ${env.JOB_NAME} #${env.BUILD_NUMBER}
Branch: ${env.BRANCH_NAME}
Commit: ${env.GIT_SHA_SHORT}
Commit Subject: ${env.COMMIT_SUBJECT}
Image Tag: ${env.IMAGE_TAG}
URL: ${env.BUILD_URL}""".stripIndent().trim()

        catchError(buildResult: 'SUCCESS', stageResult: 'FAILURE') {
          withCredentials([string(credentialsId: 'discord-webhook', variable: 'DISCORD_WEBHOOK')]) {
            writeFile file: 'payload.json', text: JsonOutput.toJson([content: msg])
            sh '''
              set +e
              curl -sS -H "Content-Type: application/json" \
                -X POST \
                --data @payload.json \
                "$DISCORD_WEBHOOK" >/dev/null 2>&1
              exit 0
            '''
          }
        }

        catchError(buildResult: 'SUCCESS', stageResult: 'FAILURE') {
          emailext(
            to: "${EMAIL_TO}",
            subject: "${emoji} FEATURE CI ${result} - ${JOB_NAME} #${BUILD_NUMBER}",
            body: msg
          )
        }
      }
    }
  }
}