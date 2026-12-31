{{/*
Expand the name of the chart.
*/}}
{{- define "filebrowser-quantum.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
*/}}
{{- define "filebrowser-quantum.fullname" -}}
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
{{- define "filebrowser-quantum.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels.
*/}}
{{- define "filebrowser-quantum.labels" -}}
helm.sh/chart: {{ include "filebrowser-quantum.chart" . }}
{{ include "filebrowser-quantum.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels.
*/}}
{{- define "filebrowser-quantum.selectorLabels" -}}
app.kubernetes.io/name: {{ include "filebrowser-quantum.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/*
Secret name.
*/}}
{{- define "filebrowser-quantum.secretName" -}}
{{- if .Values.secretEnv.existingSecret.name }}
{{- .Values.secretEnv.existingSecret.name }}
{{- else if .Values.secretEnv.name }}
{{- .Values.secretEnv.name }}
{{- else }}
{{- printf "%s-secret" (include "filebrowser-quantum.fullname" .) }}
{{- end }}
{{- end }}

{{/*
ConfigMap name.
*/}}
{{- define "filebrowser-quantum.configName" -}}
{{- printf "%s-config" (include "filebrowser-quantum.fullname" . | trunc 56 | trimSuffix "-") }}
{{- end }}
