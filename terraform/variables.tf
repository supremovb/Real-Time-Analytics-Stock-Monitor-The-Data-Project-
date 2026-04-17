variable "project_name" {
  description = "Name used for cloud resources"
  type        = string
  default     = "stock-monitor"
}

variable "upstash_email" {
  description = "Upstash account email"
  type        = string
}

variable "upstash_api_key" {
  description = "Upstash management API key"
  type        = string
  sensitive   = true
}

variable "upstash_region" {
  description = "Upstash Redis region"
  type        = string
  default     = "us-east-1"
}
