pipeline {
  agent {
    kubernetes {
      // חשוב: אם לפי הדרישה שלך agents צריכים להיות ב-default
      namespace 'default'
      yaml """
apiVersion: v1
kind: Pod
spec:
  serviceAccountName: default
  containers:
  - name: tools
    image: alpine/helm:3.15.2
    command: ['sh','-c','cat']
    tty: true
  - name: python
    image: python:3.12-slim
    command: ['sh','-c','cat']
    tty: true
  - name: kaniko
    image: gcr.io/kaniko-project/executor:v1.23.2
    command: ['sh','-c','cat']
    tty: true
    volumeMounts:
    - name: docker-config
      mountPath: /kaniko/.docker
  volumes:
  - name: docker-config
    emptyDir: {}
"""
    }
  }

  environment {
    DOCKERHUB_CRED_ID = "dockerhub-creds"
    DISCORD_CRED_ID   = "discord-webhook"
    EMAIL_TO          = "shayca6@gmail.com"   // 🔥 פה אתה משנה מייל אם צריך
    BACKEND_IMAGE     = "shayca6/spotishay-backend"
    FRONTEND_IMAGE    = "shayca6/spotishay-frontend"
    CHART_DIR         = "helm/spotishay"
    VALUES_FILE       = "helm/spotishay/values-dev.yaml"
  }

  options {
    timestamps()
    disableConcurrentBuilds()
  }

  stages {
    stage("Checkout") {
      steps {
        checkout scm
        script {
          env.SHORT_SHA = sh(script: "git rev-parse --short HEAD", returnStdout: true).trim()
        }
      }
    }

    stage("Unit Tests (pytest)") {
      steps {
        container("python") {
          sh """
            python -V
            pip install -r requirements.txt
            pytest -q
          """
        }
      }
    }

    stage("Helm lint + template") {
      steps {
        container("tools") {
          sh """
            helm lint ${CHART_DIR} -f ${VALUES_FILE}
            helm template spotishay ${CHART_DIR} -f ${VALUES_FILE} >/dev/null
          """
        }
      }
    }

    stage("Build images (no-push) - Kaniko") {
      steps {
        withCredentials([usernamePassword(credentialsId: "${DOCKERHUB_CRED_ID}", usernameVariable: 'DH_USER', passwordVariable: 'DH_PASS')]) {
          container("kaniko") {
            sh """
              mkdir -p /kaniko/.docker
              cat > /kaniko/.docker/config.json <<EOF
              { "auths": { "https://index.docker.io/v1/": { "auth": "$(echo -n $DH_USER:$DH_PASS | base64 | tr -d '\\n')" } } }
EOF
              /kaniko/executor --context $PWD/backend --dockerfile $PWD/backend/Dockerfile --destination ${BACKEND_IMAGE}:${SHORT_SHA} --no-push
              /kaniko/executor --context $PWD/frontend --dockerfile $PWD/frontend/Dockerfile --destination ${FRONTEND_IMAGE}:${SHORT_SHA} --no-push
            """
          }
        }
      }
    }
  }

  post {
    failure {
      script {
        notifyDiscord("❌ FEATURE CI FAILED: ${env.JOB_NAME} #${env.BUILD_NUMBER}\\n${env.BUILD_URL}")
        notifyEmail("FAILED")
      }
    }
    fixed {
      script {
        notifyDiscord("✅ FEATURE CI FIXED: ${env.JOB_NAME} #${env.BUILD_NUMBER}\\n${env.BUILD_URL}")
        notifyEmail("FIXED")
      }
    }
  }
}

def notifyDiscord(String msg) {
  withCredentials([string(credentialsId: env.DISCORD_CRED_ID, variable: 'DISCORD_WEBHOOK')]) {
    container("tools") {
      sh """
        apk add --no-cache curl >/dev/null 2>&1 || true
        curl -s -H "Content-Type: application/json" -X POST \
          -d '{"content":"${msg.replace('"','\\"')}"}' \
          "$DISCORD_WEBHOOK" >/dev/null
      """
    }
  }
}

def notifyEmail(String state) {
  emailext(
    to: env.EMAIL_TO,
    subject: "[${state}] ${env.JOB_NAME} #${env.BUILD_NUMBER}",
    body: """Build: ${env.BUILD_URL}
Branch: ${env.BRANCH_NAME}
Result: ${currentBuild.currentResult}
"""
  )
}
