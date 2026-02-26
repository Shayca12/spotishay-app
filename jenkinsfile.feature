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
  }

  environment {
    DOCKERHUB_USER = "shayca6"
    CHART_DIR      = "helm/spotishay"
    BACKEND_DIR    = "backend"
    FRONTEND_DIR   = "frontend"
    EMAIL_TO       = "shayca6@gmail.com"   // <-- פה לשנות מייל אם תרצה
  }

  stages {
    stage('Checkout') {
      steps { checkout scm }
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
      environment {
        SAFE_BRANCH = "${env.BRANCH_NAME.replaceAll('[^a-zA-Z0-9_.-]', '-')}"
        IMAGE_TAG   = "${SAFE_BRANCH}-${env.GIT_COMMIT.take(7)}"
      }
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
    failure {
      script {
        // Discord (don't fail build if Discord fails)
        withCredentials([string(credentialsId: 'discord-webhook', variable: 'DISCORD_WEBHOOK')]) {
          sh '''
            set +e
            cat > payload.json <<'JSON'
{
  "content": "❌ FEATURE CI FAILED\\nJob: ${JOB_NAME} #${BUILD_NUMBER}\\nBranch: ${BRANCH_NAME}\\nCommit: ${GIT_COMMIT}\\nURL: ${BUILD_URL}"
}
JSON
            curl -sS -H "Content-Type: application/json" -X POST --data @payload.json "$DISCORD_WEBHOOK" >/dev/null 2>&1
            exit 0
          '''
        }

        // Email (don't fail build if mail fails)
        catchError(buildResult: 'SUCCESS', stageResult: 'FAILURE') {
          emailext(
            to: "${EMAIL_TO}",
            subject: "❌ Jenkins FEATURE CI FAILED - ${JOB_NAME} #${BUILD_NUMBER}",
            body: """Build FAILED
Job: ${JOB_NAME}
Build: #${BUILD_NUMBER}
Branch: ${BRANCH_NAME}
Commit: ${GIT_COMMIT}
URL: ${BUILD_URL}
"""
          )
        }
      }
    }

    fixed {
      script {
        withCredentials([string(credentialsId: 'discord-webhook', variable: 'DISCORD_WEBHOOK')]) {
          sh '''
            set +e
            cat > payload.json <<'JSON'
{
  "content": "✅ FEATURE CI FIXED\\nJob: ${JOB_NAME} #${BUILD_NUMBER}\\nBranch: ${BRANCH_NAME}\\nURL: ${BUILD_URL}"
}
JSON
            curl -sS -H "Content-Type: application/json" -X POST --data @payload.json "$DISCORD_WEBHOOK" >/dev/null 2>&1
            exit 0
          '''
        }

        catchError(buildResult: 'SUCCESS', stageResult: 'FAILURE') {
          emailext(
            to: "${EMAIL_TO}",
            subject: "✅ Jenkins FEATURE CI FIXED - ${JOB_NAME} #${BUILD_NUMBER}",
            body: """Build FIXED
Job: ${JOB_NAME}
Build: #${BUILD_NUMBER}
Branch: ${BRANCH_NAME}
URL: ${BUILD_URL}
"""
          )
        }
      }
    }
  }
}
