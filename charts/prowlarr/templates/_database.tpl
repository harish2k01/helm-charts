{{/*
How this application reads PostgreSQL settings. style is one of servarr,
bazarr or seerr; envPrefix is only used by servarr applications.
*/}}
{{- define "media-app.databaseProfile" -}}
style: servarr
envPrefix: PROWLARR
{{- end }}

{{/*
Selected database backend: sqlite (default), postgresql, cnpg or external.
*/}}
{{- define "media-app.databaseMode" -}}
{{- $db := .Values.database -}}
{{- $enabled := list -}}
{{- if $db.postgresql.enabled }}{{ $enabled = append $enabled "postgresql" }}{{ end -}}
{{- if $db.cnpg.enabled }}{{ $enabled = append $enabled "cnpg" }}{{ end -}}
{{- if $db.external.enabled }}{{ $enabled = append $enabled "external" }}{{ end -}}
{{- if gt (len $enabled) 1 -}}
{{- fail "Enable only one database section: database.postgresql, database.cnpg or database.external. Leave all disabled to keep SQLite." -}}
{{- end -}}
{{- if $enabled }}{{ first $enabled }}{{ else }}sqlite{{ end -}}
{{- end }}

{{/* Name of the CloudNativePG Cluster; its services and Secrets derive from it. */}}
{{- define "media-app.cnpgClusterName" -}}
{{- default (printf "%s-cnpg" (include "media-app.fullname" . | trunc 50 | trimSuffix "-")) .Values.database.cnpg.clusterName | trunc 50 | trimSuffix "-" -}}
{{- end }}

{{/* Stable labels for immutable StatefulSet claim templates; overrides are pinned at install time. */}}
{{- define "media-app.claimTemplateLabels" -}}
{{- $labels := include "media-app.selectorLabels" .root | fromYaml -}}
{{- $_ := set $labels "app.kubernetes.io/managed-by" .root.Release.Service -}}
{{- $_ := set $labels "app.kubernetes.io/component" "database" -}}
{{- toYaml (mergeOverwrite $labels (default dict .labels)) -}}
{{- end }}

{{/*
Connection details for the selected PostgreSQL backend as YAML:
host, port, username, database, logDatabase, secretName and passwordKey.
*/}}
{{- define "media-app.databaseConnection" -}}
{{- $mode := include "media-app.databaseMode" . -}}
{{- $db := .Values.database -}}
{{- $fullname := include "media-app.fullname" . -}}
{{- if eq $mode "postgresql" -}}
host: {{ printf "%s-db" $fullname | quote }}
port: {{ $db.postgresql.service.port | toString | quote }}
username: {{ required "database.postgresql.auth.username is required" $db.postgresql.auth.username | quote }}
database: {{ required "database.postgresql.auth.database is required" $db.postgresql.auth.database | quote }}
logDatabase: {{ default "" $db.postgresql.auth.logDatabase | quote }}
secretName: {{ default (printf "%s-db" $fullname) $db.postgresql.auth.existingSecret | quote }}
passwordKey: {{ $db.postgresql.auth.passwordKey | quote }}
{{- else if eq $mode "cnpg" -}}
{{- $cluster := include "media-app.cnpgClusterName" . -}}
host: {{ printf "%s-rw" $cluster | quote }}
port: "5432"
username: {{ required "database.cnpg.owner is required" $db.cnpg.owner | quote }}
database: {{ required "database.cnpg.database is required" $db.cnpg.database | quote }}
logDatabase: {{ default "" $db.cnpg.logDatabase | quote }}
secretName: {{ printf "%s-app" $cluster | quote }}
passwordKey: "password"
{{- else if eq $mode "external" -}}
host: {{ required "database.external.host is required when database.external.enabled=true" $db.external.host | quote }}
port: {{ $db.external.port | toString | quote }}
username: {{ required "database.external.username is required when database.external.enabled=true" $db.external.username | quote }}
database: {{ required "database.external.database is required" $db.external.database | quote }}
logDatabase: {{ default "" $db.external.logDatabase | quote }}
secretName: {{ default (printf "%s-db-external" $fullname) $db.external.existingSecret | quote }}
passwordKey: {{ $db.external.passwordKey | quote }}
{{- end -}}
{{- end }}

{{/* Environment variable names the chart owns while PostgreSQL is enabled. */}}
{{- define "media-app.databaseManagedKeys" -}}
{{- $keys := list -}}
{{- if ne (include "media-app.databaseMode" .) "sqlite" -}}
{{- $p := include "media-app.databaseProfile" . | fromYaml -}}
{{- if eq $p.style "servarr" -}}
{{- range list "HOST" "PORT" "USER" "PASSWORD" "MAINDB" "LOGDB" -}}
{{- $keys = append $keys (printf "%s__POSTGRES__%s" $p.envPrefix .) -}}
{{- end -}}
{{- else if eq $p.style "bazarr" -}}
{{- $keys = list "POSTGRES_ENABLED" "POSTGRES_HOST" "POSTGRES_PORT" "POSTGRES_DATABASE" "POSTGRES_USERNAME" "POSTGRES_PASSWORD" "POSTGRES_URL" -}}
{{- else if eq $p.style "seerr" -}}
{{- $keys = list "DB_TYPE" "DB_HOST" "DB_PORT" "DB_USER" "DB_PASS" "DB_NAME" "DB_SOCKET_PATH" -}}
{{- end -}}
{{- end -}}
{{- toYaml $keys -}}
{{- end }}

{{/* Application environment variables pointing at the selected PostgreSQL backend. */}}
{{- define "media-app.databaseEnv" -}}
{{- if ne (include "media-app.databaseMode" .) "sqlite" -}}
{{- $c := include "media-app.databaseConnection" . | fromYaml -}}
{{- $p := include "media-app.databaseProfile" . | fromYaml -}}
{{- $password := dict "valueFrom" (dict "secretKeyRef" (dict "name" $c.secretName "key" $c.passwordKey)) -}}
{{- if eq $p.style "servarr" }}
- name: {{ $p.envPrefix }}__POSTGRES__HOST
  value: {{ $c.host | quote }}
- name: {{ $p.envPrefix }}__POSTGRES__PORT
  value: {{ $c.port | quote }}
- name: {{ $p.envPrefix }}__POSTGRES__USER
  value: {{ $c.username | quote }}
- name: {{ $p.envPrefix }}__POSTGRES__PASSWORD
  {{- toYaml $password | nindent 2 }}
- name: {{ $p.envPrefix }}__POSTGRES__MAINDB
  value: {{ $c.database | quote }}
- name: {{ $p.envPrefix }}__POSTGRES__LOGDB
  value: {{ required "A log database name is required for this application" $c.logDatabase | quote }}
{{- else if eq $p.style "bazarr" }}
- name: POSTGRES_ENABLED
  value: "true"
- name: POSTGRES_HOST
  value: {{ $c.host | quote }}
- name: POSTGRES_PORT
  value: {{ $c.port | quote }}
- name: POSTGRES_DATABASE
  value: {{ $c.database | quote }}
- name: POSTGRES_USERNAME
  value: {{ $c.username | quote }}
- name: POSTGRES_PASSWORD
  {{- toYaml $password | nindent 2 }}
{{- else if eq $p.style "seerr" }}
- name: DB_TYPE
  value: "postgres"
- name: DB_HOST
  value: {{ $c.host | quote }}
- name: DB_PORT
  value: {{ $c.port | quote }}
- name: DB_USER
  value: {{ $c.username | quote }}
- name: DB_PASS
  {{- toYaml $password | nindent 2 }}
- name: DB_NAME
  value: {{ $c.database | quote }}
{{- end }}
{{- end -}}
{{- end }}

{{/* Init container that waits for a chart-managed PostgreSQL service. */}}
{{- define "media-app.databaseWaitInitContainer" -}}
{{- $mode := include "media-app.databaseMode" . -}}
{{- if and (has $mode (list "postgresql" "cnpg")) .Values.database.waitForDatabase.enabled -}}
{{- $c := include "media-app.databaseConnection" . | fromYaml }}
- name: wait-for-db
  image: "{{ .Values.database.waitForDatabase.image.repository }}:{{ .Values.database.waitForDatabase.image.tag }}"
  imagePullPolicy: {{ .Values.database.waitForDatabase.image.pullPolicy }}
  command:
    - sh
    - -c
    - until nc -z {{ $c.host }} {{ $c.port }}; do echo waiting for PostgreSQL; sleep 2; done
  {{- with .Values.database.waitForDatabase.securityContext }}
  securityContext:
    {{- toYaml . | nindent 4 }}
  {{- end }}
{{- end -}}
{{- end }}
