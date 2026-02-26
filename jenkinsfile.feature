pipeline {
  agent any

  environment {
    APP_NAME      = "spotishay"
    DOCKERHUB_USER = "shayca6"          // <-- אם תשנה יוזר דוקר האב, כאן
    EMAIL_TO      = "shayca6@gmail.com" // <-- כאן לשנות מייל
    DISCORD_WEBHOOK = credentials('discord-webhook')

    BACKEND_IMAGE  = "${DOCKERHUB_USER}/spotishay-backend"
    FRONTEND_IMAGE = "${DOCKERHUB_USER}/spotishay-frontend"
    IMAGE_TAG      = "${env.GIT_COMMIT}".take(7)
  }

  options {
    skipDefaultCheckout(false)
    timestamps()
  }

  stages {
    stage('Checkout') {
      steps { checkout scm }
    }

    stage('Unit Tests (pytest)') {
      steps {
        dir('backend') {
          sh '''
            python -V
            pip install -r requirements.txt
            pytest -q
          '''
        }
      }
    }

    stage('Build Docker Images (no push)') {
      steps {
        sh """
          docker build -t ${BACKEND_IMAGE}:${IMAGE_TAG} -f backend/Dockerfile .
          docker build -t ${FRONTEND_IMAGE}:${IMAGE_TAG} -f frontend/Dockerfile frontend
        """
      }
    }

    stage('Helm Lint + Template') {
      steps {
        sh '''
          helm lint helm/spotishay
          helm template spotishay helm/spotishay -f helm/spotishay/values-dev.yaml > /tmp/rendered.yaml
        '''
      }
    }
  }

  post {
    failure {
      script {
        def msg = "❌ ${env.JOB_NAME} #${env.BUILD_NUMBER} FAILED\\nBranch: ${env.BRANCH_NAME}\\nCommit: ${env.GIT_COMMIT}\\n${env.BUILD_URL}"
        sh """curl -H "Content-Type: application/json" -X POST -d '{"content":"${msg}"}' "${DISCORD_WEBHOOK}" """
      }
      emailext(
        to: "${EMAIL_TO}",
        subject: "FAILED: ${env.JOB_NAME} #${env.BUILD_NUMBER} (${env.BRANCH_NAME})",
        body: "Build failed.\\n\\nJob: ${env.JOB_NAME}\\nBranch: ${env.BRANCH_NAME}\\nURL: ${env.BUILD_URL}"
      )
    }

    success {
      script {
        // notify only "back from failure"
        if (currentBuild.previousBuild?.result == 'FAILURE') {
          def msg = "✅ ${env.JOB_NAME} back to NORMAL\\nBranch: ${env.BRANCH_NAME}\\n${env.BUILD_URL}"
          sh """curl -H "Content-Type: application/json" -X POST -d '{"content":"${msg}"}' "${DISCORD_WEBHOOK}" """
          emailext(
            to: "${EMAIL_TO}",
            subject: "RECOVERED: ${env.JOB_NAME} (${env.BRANCH_NAME})",
            body: "Build is back to normal.\\n\\nJob: ${env.JOB_NAME}\\nBranch: ${env.BRANCH_NAME}\\nURL: ${env.BUILD_URL}"
          )
        }
      }
    }
  }
}
