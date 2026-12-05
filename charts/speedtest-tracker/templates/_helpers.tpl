{{/*
Expand the name of the chart.
*/}}
{{- define "speedtest-tracker.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
*/}}
{{- define "speedtest-tracker.fullname" -}}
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
{{- define "speedtest-tracker.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels.
*/}}
{{- define "speedtest-tracker.labels" -}}
helm.sh/chart: {{ include "speedtest-tracker.chart" . }}
{{ include "speedtest-tracker.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels.
*/}}
{{- define "speedtest-tracker.selectorLabels" -}}
app.kubernetes.io/name: {{ include "speedtest-tracker.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/* Stable labels for immutable StatefulSet claim templates; overrides are pinned at install time. */}}
{{- define "speedtest-tracker.claimTemplateLabels" -}}
{{- $labels := include "speedtest-tracker.selectorLabels" .root | fromYaml -}}
{{- $_ := set $labels "app.kubernetes.io/managed-by" .root.Release.Service -}}
{{- if .component -}}
{{- $_ := set $labels "app.kubernetes.io/component" .component -}}
{{- end -}}
{{- toYaml (mergeOverwrite $labels (default dict .labels)) -}}
{{- end }}

{{/* Name of the CloudNativePG Cluster; its services and Secrets derive from it. */}}
{{- define "speedtest-tracker.cnpgClusterName" -}}
{{- default (printf "%s-cnpg" (include "speedtest-tracker.fullname" . | trunc 50 | trimSuffix "-")) .Values.database.cnpg.clusterName | trunc 50 | trimSuffix "-" -}}
{{- end }}

{{/* Bundled PostgreSQL connection used as a CloudNativePG import source. */}}
{{- define "speedtest-tracker.cnpgImportBundledSource" -}}
{{- $pg := .Values.database.postgresql -}}
host: {{ printf "%s-db" (include "speedtest-tracker.fullname" .) | quote }}
port: {{ $pg.service.port | toString | quote }}
database: {{ $pg.auth.database | quote }}
username: {{ $pg.auth.username | quote }}
secretName: {{ default (printf "%s-db" (include "speedtest-tracker.fullname" .)) $pg.auth.existingSecret | quote }}
passwordKey: {{ $pg.auth.passwordKey | quote }}
{{- end }}
