{{/*
Expand the name of the chart.
*/}}
{{- define "vaultwarden.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
*/}}
{{- define "vaultwarden.fullname" -}}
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
{{- define "vaultwarden.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels.
*/}}
{{- define "vaultwarden.labels" -}}
helm.sh/chart: {{ include "vaultwarden.chart" . }}
{{ include "vaultwarden.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels.
*/}}
{{- define "vaultwarden.selectorLabels" -}}
app.kubernetes.io/name: {{ include "vaultwarden.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/*
Secret name for generated or existing secret-backed environment variables.
*/}}
{{- define "vaultwarden.secretName" -}}
{{- if .Values.secretEnv.existingSecret.name -}}
{{- .Values.secretEnv.existingSecret.name -}}
{{- else if .Values.secretEnv.name -}}
{{- .Values.secretEnv.name -}}
{{- else -}}
{{- printf "%s-env" (include "vaultwarden.fullname" .) | trunc 63 | trimSuffix "-" -}}
{{- end -}}
{{- end }}

{{/*
Selector labels for the bundled PostgreSQL pods. The name differs from the
application's, so the application Deployment and Service never select them.
*/}}
{{- define "vaultwarden.databaseSelectorLabels" -}}
app.kubernetes.io/name: {{ printf "%s-db" (include "vaultwarden.name" .) | trunc 63 | trimSuffix "-" }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/component: database
{{- end }}

{{/* Labels for the bundled PostgreSQL resources. */}}
{{- define "vaultwarden.databaseLabels" -}}
helm.sh/chart: {{ include "vaultwarden.chart" . }}
{{ include "vaultwarden.databaseSelectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Stable labels for the bundled PostgreSQL volume claim template, which is
immutable. They never include version labels.
*/}}
{{- define "vaultwarden.claimTemplateLabels" -}}
{{- $labels := include "vaultwarden.databaseSelectorLabels" .root | fromYaml -}}
{{- $_ := set $labels "app.kubernetes.io/managed-by" .root.Release.Service -}}
{{- toYaml (mergeOverwrite $labels (default dict .labels)) -}}
{{- end }}

{{/* Name of the bundled PostgreSQL StatefulSet, Service and generated Secret. */}}
{{- define "vaultwarden.databaseName" -}}
{{- printf "%s-db" (include "vaultwarden.fullname" . | trunc 60 | trimSuffix "-") -}}
{{- end }}

{{/* Name of the CloudNativePG Cluster; its services and Secrets derive from it. */}}
{{- define "vaultwarden.cnpgClusterName" -}}
{{- default (printf "%s-cnpg" (include "vaultwarden.fullname" . | trunc 50 | trimSuffix "-")) .Values.database.cnpg.clusterName | trunc 50 | trimSuffix "-" -}}
{{- end }}

{{/* Bundled PostgreSQL connection used as a CloudNativePG import source. */}}
{{- define "vaultwarden.cnpgImportBundledSource" -}}
{{- $pg := .Values.database.postgresql -}}
host: {{ include "vaultwarden.databaseName" . | quote }}
port: {{ $pg.service.port | toString | quote }}
database: {{ $pg.auth.database | quote }}
username: {{ $pg.auth.username | quote }}
secretName: {{ default (include "vaultwarden.databaseName" .) $pg.auth.existingSecret | quote }}
passwordKey: {{ $pg.auth.passwordKey | quote }}
{{- end }}

{{/*
Database Vaultwarden connects to: sqlite (no section enabled), postgresql,
cnpg or external. database.postgresql may stay enabled next to database.cnpg
only while it is the CloudNativePG import source.
*/}}
{{- define "vaultwarden.databaseMode" -}}
{{- $db := .Values.database -}}
{{- $count := 0 -}}
{{- range list $db.postgresql.enabled $db.cnpg.enabled $db.external.enabled }}{{ if . }}{{ $count = add1 $count }}{{ end }}{{ end -}}
{{- if and $db.postgresql.enabled $db.cnpg.enabled $db.cnpg.import.enabled (eq $db.cnpg.import.source "bundled") }}{{ $count = sub $count 1 }}{{ end -}}
{{- if gt $count 1 -}}
{{- fail "Enable only one database section: database.postgresql, database.cnpg or database.external (database.postgresql may stay enabled with database.cnpg only as its import source)" -}}
{{- end -}}
{{- if $db.cnpg.enabled }}cnpg{{ else if $db.postgresql.enabled }}postgresql{{ else if $db.external.enabled }}external{{ else }}sqlite{{ end -}}
{{- end }}

{{/*
DATABASE_URL and the password it is built from, for PostgreSQL modes. The
bundled and CloudNativePG modes share a value-based DATABASE_URL, so switching
between them never turns one env entry from value into valueFrom.
*/}}
{{- define "vaultwarden.databaseEnv" -}}
{{- $mode := include "vaultwarden.databaseMode" . -}}
{{- if eq $mode "postgresql" }}
{{- $pg := .Values.database.postgresql }}
- name: DATABASE_PASSWORD
  valueFrom:
    secretKeyRef:
      name: {{ default (include "vaultwarden.databaseName" .) $pg.auth.existingSecret }}
      key: {{ $pg.auth.passwordKey }}
- name: DATABASE_URL
  value: {{ printf "postgresql://%s:$(DATABASE_PASSWORD)@%s:%v/%s" $pg.auth.username (include "vaultwarden.databaseName" .) $pg.service.port $pg.auth.database | quote }}
{{- else if eq $mode "cnpg" }}
{{- $cnpg := .Values.database.cnpg }}
# Password generated by the CloudNativePG operator.
- name: DATABASE_PASSWORD
  valueFrom:
    secretKeyRef:
      name: {{ include "vaultwarden.cnpgClusterName" . }}-app
      key: password
- name: DATABASE_URL
  value: {{ printf "postgresql://%s:$(DATABASE_PASSWORD)@%s-rw:5432/%s" $cnpg.owner (include "vaultwarden.cnpgClusterName" .) $cnpg.database | quote }}
{{- else if eq $mode "external" }}
- name: DATABASE_URL
  valueFrom:
    secretKeyRef:
      name: {{ default (printf "%s-db-external" (include "vaultwarden.fullname" .)) .Values.database.external.existingSecret }}
      key: {{ .Values.database.external.databaseUrlKey }}
{{- end }}
{{- end }}

{{/* Init container that waits for a chart-managed PostgreSQL service. */}}
{{- define "vaultwarden.databaseWaitInitContainer" -}}
{{- $mode := include "vaultwarden.databaseMode" . -}}
{{- $wait := .Values.database.waitForDatabase -}}
{{- if and (has $mode (list "postgresql" "cnpg")) $wait.enabled }}
{{- $host := ternary (printf "%s-rw" (include "vaultwarden.cnpgClusterName" .)) (include "vaultwarden.databaseName" .) (eq $mode "cnpg") }}
{{- $port := ternary 5432 .Values.database.postgresql.service.port (eq $mode "cnpg") }}
- name: wait-for-db
  image: "{{ $wait.image.repository }}:{{ $wait.image.tag }}"
  imagePullPolicy: {{ $wait.image.pullPolicy }}
  command:
    - sh
    - -c
    - until nc -z {{ $host }} {{ $port }}; do echo waiting for PostgreSQL; sleep 2; done
  {{- with $wait.securityContext }}
  securityContext:
    {{- toYaml . | nindent 4 }}
  {{- end }}
{{- end }}
{{- end }}
