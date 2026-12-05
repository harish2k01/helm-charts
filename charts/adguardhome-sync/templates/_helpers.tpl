{{/*
Expand the name of the chart.
*/}}
{{- define "adguardhome-sync.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
*/}}
{{- define "adguardhome-sync.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
Create chart name and version as used by the chart label.
*/}}
{{- define "adguardhome-sync.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels.
*/}}
{{- define "adguardhome-sync.labels" -}}
helm.sh/chart: {{ include "adguardhome-sync.chart" . }}
{{ include "adguardhome-sync.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels.
*/}}
{{- define "adguardhome-sync.selectorLabels" -}}
app.kubernetes.io/name: {{ include "adguardhome-sync.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/*
Name of the Secret holding AdGuard Home logins.
*/}}
{{- define "adguardhome-sync.credentialsSecretName" -}}
{{- .Values.credentials.secretName | default (printf "%s-credentials" (include "adguardhome-sync.fullname" .)) | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Environment variable entry from the credentials Secret.
Arguments: dict with ctx, name (env var), key (Secret key), optional (bool).
*/}}
{{- define "adguardhome-sync.secretEnv" -}}
- name: {{ .name }}
  valueFrom:
    secretKeyRef:
      name: {{ include "adguardhome-sync.credentialsSecretName" .ctx }}
      key: {{ .key }}
      {{- if .optional }}
      optional: true
      {{- end }}
{{- end }}

{{/*
Non-empty when an origin and at least one replica are configured. Until then
the chart renders no workload (so default values lint cleanly) and NOTES say why.
*/}}
{{- define "adguardhome-sync.configured" -}}
{{- if and .Values.sync.origin.url .Values.sync.replicas }}true{{ end }}
{{- end }}
