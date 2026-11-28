{{/*
Expand the name of the chart.
*/}}
{{- define "firefly-iii.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
*/}}
{{- define "firefly-iii.fullname" -}}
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
{{- define "firefly-iii.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels.
*/}}
{{- define "firefly-iii.labels" -}}
helm.sh/chart: {{ include "firefly-iii.chart" . }}
{{ include "firefly-iii.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels.
*/}}
{{- define "firefly-iii.selectorLabels" -}}
app.kubernetes.io/name: {{ include "firefly-iii.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/*
PostgreSQL service name.
*/}}
{{- define "firefly-iii.postgresServiceName" -}}
{{- printf "%s-postgres" (include "firefly-iii.fullname" .) | trunc 63 | trimSuffix "-" -}}
{{- end }}

{{/*
Firefly application secret name.
*/}}
{{- define "firefly-iii.fireflySecretName" -}}
{{- default (include "firefly-iii.fullname" .) .Values.firefly.secrets.existingSecret -}}
{{- end }}

{{/* Name of the CloudNativePG Cluster; its services and Secrets derive from it. */}}
{{- define "firefly-iii.cnpgClusterName" -}}
{{- default (printf "%s-cnpg" (include "firefly-iii.fullname" . | trunc 50 | trimSuffix "-")) .Values.cnpg.clusterName | trunc 50 | trimSuffix "-" -}}
{{- end }}

{{/* Bundled PostgreSQL connection used as a CloudNativePG import source. */}}
{{- define "firefly-iii.cnpgImportBundledSource" -}}
host: {{ include "firefly-iii.postgresServiceName" . | quote }}
port: {{ .Values.postgres.service.port | toString | quote }}
database: {{ .Values.postgres.auth.database | quote }}
username: {{ .Values.postgres.auth.username | quote }}
secretName: {{ include "firefly-iii.fireflySecretName" . | quote }}
passwordKey: "DB_PASSWORD"
{{- end }}

{{/*
Database the application connects to: postgres (bundled), cnpg or external.
postgres may stay enabled next to cnpg only while it is the import source.
*/}}
{{- define "firefly-iii.databaseMode" -}}
{{- $count := 0 -}}
{{- range list .Values.postgres.enabled .Values.cnpg.enabled .Values.externalDatabase.enabled }}{{ if . }}{{ $count = add1 $count }}{{ end }}{{ end -}}
{{- if and .Values.postgres.enabled .Values.cnpg.enabled .Values.cnpg.import.enabled (eq .Values.cnpg.import.source "bundled") }}{{ $count = sub $count 1 }}{{ end -}}
{{- if gt $count 1 -}}
{{- fail "Enable only one database section: postgres, cnpg or externalDatabase (postgres may stay enabled with cnpg only as its import source)" -}}
{{- end -}}
{{- if .Values.cnpg.enabled }}cnpg{{ else if .Values.postgres.enabled }}postgres{{ else if .Values.externalDatabase.enabled }}external{{ else -}}
{{- fail "Firefly III requires PostgreSQL. Enable postgres, cnpg or externalDatabase." -}}
{{- end -}}
{{- end }}

{{/* Connection details for the selected database as YAML. */}}
{{- define "firefly-iii.databaseConnection" -}}
{{- $mode := include "firefly-iii.databaseMode" . -}}
{{- if eq $mode "cnpg" -}}
host: {{ printf "%s-rw" (include "firefly-iii.cnpgClusterName" .) | quote }}
port: "5432"
database: {{ .Values.cnpg.database | quote }}
username: {{ .Values.cnpg.owner | quote }}
secretName: {{ printf "%s-app" (include "firefly-iii.cnpgClusterName" .) | quote }}
passwordKey: "password"
{{- else if eq $mode "external" -}}
{{- $ext := .Values.externalDatabase -}}
host: {{ required "externalDatabase.host is required when externalDatabase.enabled=true" $ext.host | quote }}
port: {{ $ext.port | toString | quote }}
database: {{ required "externalDatabase.database is required" $ext.database | quote }}
username: {{ required "externalDatabase.username is required" $ext.username | quote }}
secretName: {{ default (include "firefly-iii.fireflySecretName" .) $ext.existingSecret | quote }}
passwordKey: {{ ternary $ext.passwordKey "DB_PASSWORD" (not (empty $ext.existingSecret)) | quote }}
{{- else -}}
host: {{ include "firefly-iii.postgresServiceName" . | quote }}
port: {{ .Values.postgres.service.port | toString | quote }}
database: {{ .Values.postgres.auth.database | quote }}
username: {{ .Values.postgres.auth.username | quote }}
secretName: {{ include "firefly-iii.fireflySecretName" . | quote }}
passwordKey: "DB_PASSWORD"
{{- end -}}
{{- end }}
