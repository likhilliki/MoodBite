terraform {
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
  zone    = var.zone
}

# --------- Firestore ---------
# Note: typically a default database is created manually or via Firebase setup, but here's the resource:
resource "google_firestore_database" "database" {
  project     = var.project_id
  name        = "(default)"
  location_id = var.region
  type        = "FIRESTORE_NATIVE"
}

# --------- Cloud Tasks ---------
resource "google_cloud_tasks_queue" "checkin_nudges" {
  name     = "checkin-nudges"
  location = var.region
}

# --------- Pub/Sub ---------
resource "google_pubsub_topic" "meal_logged" {
  name = "meal-logged"
}

resource "google_pubsub_subscription" "pattern_push" {
  name  = "pattern-service-push"
  topic = google_pubsub_topic.meal_logged.name

  push_config {
    # Replace URL after Cloud Run deploy
    push_endpoint = "https://pattern-service-placeholder.a.run.app/"
  }
}

# --------- BigQuery ---------
resource "google_bigquery_dataset" "analytics" {
  dataset_id                  = "analytics"
  friendly_name               = "MoodBite Analytics"
  description                 = "Analytics dataset for meal & mood tracking"
  location                    = "US"
}

resource "google_bigquery_table" "meal_mood_triplets" {
  dataset_id = google_bigquery_dataset.analytics.dataset_id
  table_id   = "meal_mood_triplets"

  schema = <<EOF
[
  {"name": "mealId", "type": "STRING", "mode": "REQUIRED"},
  {"name": "preMoodScore", "type": "INTEGER", "mode": "REQUIRED"},
  {"name": "foodLabel", "type": "STRING", "mode": "REQUIRED"},
  {"name": "energy", "type": "INTEGER", "mode": "REQUIRED"},
  {"name": "focus", "type": "INTEGER", "mode": "REQUIRED"},
  {"name": "digestion", "type": "INTEGER", "mode": "REQUIRED"},
  {"name": "timestamp", "type": "TIMESTAMP", "mode": "REQUIRED"}
]
EOF
}

# --------- Cloud Armor (Rate Limit) ---------
resource "google_compute_security_policy" "meal_service_policy" {
  name = "meal-service-rate-limit"

  rule {
    action   = "rate_based_ban"
    priority = "1000"
    match {
      versioned_expr = "SRC_IPS_V1"
      config {
        src_ip_ranges = ["*"]
      }
    }
    rate_limit_options {
      conform_action = "allow"
      exceed_action  = "deny(429)"
      enforce_on_key = "IP"
      
      rate_limit_threshold {
        count        = 60
        interval_sec = 60
      }
      
      ban_duration_sec = 120
    }
  }

  rule {
    action   = "allow"
    priority = "2147483647"
    match {
      versioned_expr = "SRC_IPS_V1"
      config {
        src_ip_ranges = ["*"]
      }
    }
    description = "default rule"
  }
}

# --------- Cloud Run ---------
resource "google_cloud_run_v2_service" "meal_service" {
  name     = "meal-service"
  location = var.region

  template {
    containers {
      image = "gcr.io/${var.project_id}/meal-service"
    }
  }
}

resource "google_cloud_run_v2_service" "pattern_service" {
  name     = "pattern-service"
  location = var.region

  template {
    containers {
      image = "gcr.io/${var.project_id}/pattern-service"
    }
  }
}

resource "google_cloud_run_v2_service" "nudge_service" {
  name     = "nudge-service"
  location = var.region

  template {
    containers {
      image = "gcr.io/${var.project_id}/nudge-service"
    }
  }
}
