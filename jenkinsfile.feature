pipeline {
  agent {
    kubernetes {
      defaultContainer 'python'
      yaml """
apiVersion: v1
kind: Pod
spec:
  containers:
  - name: python
    image: python:3.12-slim
    command: ['sh', '-c', 'cat']
    tty: true
  - name: helm
    image: alpine/helm:3.15.4
    command: ['sh', '-c', 'cat']
    tty: true
"""
    }
  }

  environment {
    // ### CHANGE: שם credential של דיסקורד אצלך (ממה שראיתי זה discord-webhook)
    DISCORD_WEBHOOK = credentials('discord-webhook')
    // ### CHANGE: המייל שלך בלבד
    NOTIFY_EMAIL = "shayca6@gmail.com"
  }

  stages {
    stage('Checkout') {
      steps { checkout scm }
    }

    stage('Unit Tests (pytest)') {
      steps {
        container('python') {
          dir('backend') {
            sh '''
              python -V
              pip install -r requirements.txt
              pip install pytest
              pytest -q
            '''
          }
        }
      }
    }

    stage('Helm Lint + Template') {
      steps {
        container('helm') {
          sh '''
            helm version
            helm lint helm/spotishay
            helm template test helm/spotishay > /tmp/rendered.yaml
          '''
        }
      }
    }
  }

  post {
    failure {
      script {
        // דיסקורד: רק כשלון
        sh '''
          curl -H "Content-Type: application/json" -X POST \
            -d "{\"content\":\"❌ ${JOB_NAME} #${BUILD_NUMBER} FAILED\\nBranch: ${BRANCH_NAME}\\nCommit: ${GIT_COMMIT}\\n${BUILD_URL}\"}" \
            "$DISCORD_WEBHOOK" || true
        '''

        // מייל: best effort
        emailext(
          to: "${NOTIFY_EMAIL}",
          subject: "FAILED: ${JOB_NAME} #${BUILD_NUMBER}",
          body: """Build FAILED
Job: ${JOB_NAME}
Branch: ${BRANCH_NAME}
Commit: ${GIT_COMMIT}
URL: ${BUILD_URL}
"""
        )
      }
    }
    fixed {
      script {
        // חזר מכשלון -> תודיע (דרישה)
        emailext(
          to: "${NOTIFY_EMAIL}",
          subject: "FIXED: ${JOB_NAME} #${BUILD_NUMBER}",
          body: """Build FIXED (back-from-failure)
Job: ${JOB_NAME}
Branch: ${BRANCH_NAME}
URL: ${BUILD_URL}
"""
        )
      }
    }
  }
}
