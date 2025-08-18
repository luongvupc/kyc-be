export interface EmailTemplateData {
  name: string;
  token: string;
  baseUrl: string;
}

export interface EmailTemplate {
  subject: string;
  html: (data: EmailTemplateData) => string;
}

// Email template interfaces and types
// Individual templates are now located in the email/ subdirectory
