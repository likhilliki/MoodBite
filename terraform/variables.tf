variable "project_id" {
  description = "The ID of the Google Cloud project"
  type        = string
  default     = "moodbite-project"
}

variable "region" {
  description = "The region to deploy resources to"
  type        = string
  default     = "us-central1"
}

variable "zone" {
  description = "The zone to deploy resources to"
  type        = string
  default     = "us-central1-a"
}
