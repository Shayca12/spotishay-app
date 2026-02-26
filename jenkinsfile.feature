pipeline {
  agent {
    kubernetes {
      defaultContainer 'jnlp'
      yaml """
apiVersion: v1
kind: Pod
spec:
  containers:
  - name: python
    image: python:3.12-slim
    command: ["sh","-c","cat"]
    tty: true
  - name: helm
    image: alpine/helm:3.14.4
    command: ["sh","-c","cat"]
    tty: true
  - name: kaniko
    image: gcr.io/kaniko-project/executor:debug
    command: ["sh","-c","cat"]
    tty: true
"""
    }
  }

  options { timestamps(); disableConcurrentBuilds() }

  environment {
    EMAIL_TO = "shayca6@gmail.com"                 // ✅ פה המייל שלך
    DISCORD_CRED_ID = "discord-webhook"            // ✅ ID של ה-credential
    CHART_DIR = "helm/spotishay"

    // build tag רק לצורך בדיקה (לא דוחפים)
    GIT_SHA = "${env.GIT_COMMIT}".take(7)
    LOCAL_TAG = "${env.BRANCH_NAME}-${GIT_SHA}"
  }

  stages {
    stage("Checkout") { steps { checkout scm } }

    stage("Unit Tests (pytest)") {
      steps {
        container('python') {
          sh """
            set -e
            python -m pip install --upgrade pip
            pip install -r backend/requirements.txt
            pip install pytest
            pytest -q
          """
        }
      }
    }

    stage("Helm lint + template") {
      steps {
        container('helm') {
          sh """
            set -e
            helm lint ${CHART_DIR}
            helm template spotishay ${CHART_DIR} >/dev/null
          """
        }
      }
    }

    stage("Build images (no push)") {
      steps {
        container('kaniko') {
          sh """
            set -e
            /kaniko/executor --context ${WORKSPACE}/backend  --dockerfile ${WORKSPACE}/backend/Dockerfile  --destination dummy/backend:${LOCAL_TAG} --no-push
            /kaniko/executor --context ${WORKSPACE}/frontend --dockerfile ${WORKSPACE}/frontend/Dockerfile --destination dummy/frontend:${LOCAL_TAG} --no-push
          """
        }
      }
    }
  }

  post {
    failure {
      script {
        withCredentials([string(credentialsId: "${DISCORD_CRED_ID}", variable: 'DISCORD_WEBHOOK')]) {
          sh """
            curl -s -H 'Content-Type: application/json' -X POST \
              -d '{"content":"❌ FAILED (feature CI): ${JOB_NAME} #${BUILD_NUMBER}\\nBranch: ${BRANCH_NAME}\\n${BUILD_URL}"}' \
              "${DISCORD_WEBHOOK}" >/dev/null || true
          """
        }

        emailext(
          subject: "❌ FAILED (feature CI): ${JOB_NAME} #${BUILD_NUMBER}",
          body: "Build failed.\\nBranch: ${BRANCH_NAME}\\nURL: ${BUILD_URL}",
          to: "${EMAIL_TO}"
        )
      }
    }

    success {
      script {
        def prev = currentBuild.rawBuild.getPreviousBuild()
        if (prev != null && prev.getResult() != null && prev.getResult().toString() == "FAILURE") {
          emailext(
            subject: "✅ RECOVERED (feature CI): ${JOB_NAME} #${BUILD_NUMBER}",
            body: "Build is back to green.\\nBranch: ${BRANCH_NAME}\\nURL: ${BUILD_URL}",
            to: "${EMAIL_TO}"
          )
        }
      }
    }
  }
}
