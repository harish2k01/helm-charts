{{/*
Expand the name of the chart.
*/}}
{{- define "umami.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
*/}}
{{- define "umami.fullname" -}}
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
{{- define "umami.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels.
*/}}
{{- define "umami.labels" -}}
helm.sh/chart: {{ include "umami.chart" . }}
{{ include "umami.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels.
*/}}
{{- define "umami.selectorLabels" -}}
app.kubernetes.io/name: {{ include "umami.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/* Stable labels for immutable StatefulSet claim templates; overrides are pinned at install time. */}}
{{- define "umami.claimTemplateLabels" -}}
{{- $labels := include "umami.selectorLabels" .root | fromYaml -}}
{{- $_ := set $labels "app.kubernetes.io/managed-by" .root.Release.Service -}}
{{- if .component -}}
{{- $_ := set $labels "app.kubernetes.io/component" .component -}}
{{- end -}}
{{- toYaml (mergeOverwrite $labels (default dict .labels)) -}}
{{- end }}

{{/* Name of the CloudNativePG Cluster; its services and Secrets derive from it. */}}
{{- define "umami.cnpgClusterName" -}}
{{- default (printf "%s-cnpg" (include "umami.fullname" . | trunc 50 | trimSuffix "-")) .Values.database.cnpg.clusterName | trunc 50 | trimSuffix "-" -}}
{{- end }}

{{/* Bundled PostgreSQL connection used as a CloudNativePG import source. */}}
{{- define "umami.cnpgImportBundledSource" -}}
{{- $pg := .Values.database.postgresql -}}
host: {{ printf "%s-db" (include "umami.fullname" .) | quote }}
port: {{ $pg.service.port | toString | quote }}
database: {{ $pg.auth.database | quote }}
username: {{ $pg.auth.username | quote }}
secretName: {{ default (printf "%s-db" (include "umami.fullname" .)) $pg.auth.existingSecret | quote }}
passwordKey: {{ $pg.auth.passwordKey | quote }}
{{- end }}

{{/*
Database the application connects to: postgresql, cnpg or external.
database.postgresql may stay enabled next to database.cnpg only while it is
the CloudNativePG import source.
*/}}
{{- define "umami.databaseMode" -}}
{{- $db := .Values.database -}}
{{- $count := 0 -}}
{{- range list $db.postgresql.enabled $db.cnpg.enabled $db.external.enabled }}{{ if . }}{{ $count = add1 $count }}{{ end }}{{ end -}}
{{- if and $db.postgresql.enabled $db.cnpg.enabled $db.cnpg.import.enabled (eq $db.cnpg.import.source "bundled") }}{{ $count = sub $count 1 }}{{ end -}}
{{- if gt $count 1 -}}
{{- fail "Enable only one database section: database.postgresql, database.cnpg or database.external (database.postgresql may stay enabled with database.cnpg only as its import source)" -}}
{{- end -}}
{{- if $db.cnpg.enabled }}cnpg{{ else if $db.postgresql.enabled }}postgresql{{ else if $db.external.enabled }}external{{ else -}}
{{- fail "Umami requires PostgreSQL. Enable database.postgresql, database.cnpg or database.external." -}}
{{- end -}}
{{- end }}
