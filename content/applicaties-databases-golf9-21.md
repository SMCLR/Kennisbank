---
id: appdb-win-iis-wdeploy-webdeploy-uitrol
title: Webapplicaties geautomatiseerd uitrollen naar IIS met Web Deploy (msdeploy) en CI/CD
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je ASP.NET- en webapplicaties herhaalbaar en zonder handmatig kopiëren uitrolt naar IIS met Microsoft Web Deploy (msdeploy.exe) vanuit een CI/CD-pipeline.
kind: procedure
platform: Windows Server / IIS
difficulty: gemiddeld
tech: [IIS, Web Deploy, msdeploy, PowerShell, CI/CD]
tags: [iis, web-deploy, msdeploy, ci-cd, deployment, asp-net, web-management-service, app-offline, automatisering]
wp: [P2-K1-W3, B1-K3-W1]
related: [iis-website-installeren-beheren, config-bestanden-web-config-appsettings-valkuilen, appdb-win-iis-output-caching-kernel-mode]
status: practice
errorcodes: []
source: Microsoft Learn IIS Web Deploy | https://learn.microsoft.com/en-us/iis/publish/using-web-deploy/introduction-to-web-deploy | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatig bestanden kopiëren naar een IIS-server veroorzaakt regelmatig vergrendelde DLL-bestanden, overschreven productieconfiguraties en onvolledige uitrollen. Met Microsoft Web Deploy (`msdeploy.exe`) en de IIS Web Management Service (WMSvc) rol je webapplicaties atomair, beveiligd over HTTPS en volledig geautomatiseerd uit vanuit een build- of release-pipeline.

## Werking en kernbegrippen

Web Deploy synchroniseert een bron (een lokale map of een `.zip`-pakket) met een doelsite op IIS. De doelserver draait de Web Management Service (`WMSvc`) op poort 8172 (HTTPS) en de Web Deploy Handler (`WDeployConfigWriter`). Met regels zoals `AppOffline` plaatst Web Deploy tijdelijk een `app_offline.htm`-bestand zodat IIS lopende locks op binaire bestanden vrijgeeft, en met `-skip` houd je omgevingsspecifieke bestanden zoals `web.config` of uploadmappen intact.

| Parameter of regel | Functie | Praktische toepassing |
| --- | --- | --- |
| `-verb:sync` | Synchroniseert bron met doel | Standaardactie voor uitrol |
| `-source:package` | Leest een Web Deploy `.zip`-pakket | Gebruikt met build-artefacten uit CI/CD |
| `-dest:auto,computerName=...` | Doelserver, poort 8172 en gebruiker | Beveiligde uitrol via WMSvc over HTTPS |
| `-enableRule:AppOffline` | Zet site kort offline tijdens kopie | Voorkomt `ERROR_FILE_IN_USE` bij DLL-updates |
| `-enableRule:DoNotDeleteRule` | Behoudt extra bestanden op de server | Voorkomt wissen van logs of gebruikersuploads |
| `-skip:objectName=filePath` | Slaat specifieke bestanden of mappen over | Beschermt `web.config` of `appsettings.Production.json` |
| `-whatif` | Simuleert de uitrol zonder wijzigingen | Veilige pre-flight controle in pipelines |

## Configuratie en commando's

Controleer eerst op de IIS-server of de Web Management Service draait en op welke poort deze luistert.

```powershell safe
Get-Service -Name WMSVC, W3SVC | Format-Table Name, Status, StartType
Get-NetTCPConnection -LocalPort 8172 -State Listen -ErrorAction SilentlyContinue |
  Select-Object LocalAddress, LocalPort, OwningProcess
```

Schakel indien nodig extern beheer in en start `WMSVC` automatisch op.

```powershell admin
Set-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\WebManagement\Server" -Name "EnableRemoteManagement" -Value 1
Set-Service -Name WMSVC -StartupType Automatic
Restart-Service -Name WMSVC
```

Voer vanaf de build-agent een simulatie (`-whatif`) en daarna de daadwerkelijke uitrol uit met `msdeploy.exe`. Gebruik een specifiek gedelegeerd deploy-account in plaats van een volledige beheerder.

```powershell change
$msdeploy = "${env:ProgramFiles}\IIS\Microsoft Web Deploy V3\msdeploy.exe"
$package  = "C:\BuildArtifacts\MijnApp.zip"
$siteName = "MijnApp-Prod"
$target   = "https://web01.example.local:8172/msdeploy.axd?site=$siteName"

# Stap 1: droog testen met -whatif
& $msdeploy `
  -verb:sync `
  -source:package="$package" `
  -dest:auto,computerName="$target",userName="example_deploy_user",password="<wachtwoord>",authtype="Basic" `
  -enableRule:AppOffline `
  -enableRule:DoNotDeleteRule `
  -skip:objectName=filePath,absolutePath="web\.config$" `
  -whatif

# Stap 2: daadwerkelijke uitrol
& $msdeploy `
  -verb:sync `
  -source:package="$package" `
  -dest:auto,computerName="$target",userName="example_deploy_user",password="<wachtwoord>",authtype="Basic" `
  -enableRule:AppOffline `
  -enableRule:DoNotDeleteRule `
  -skip:objectName=filePath,absolutePath="web\.config$"
```

## Voorbeeld

Bij een geslaagde uitrol rapporteert `msdeploy.exe` precies welke bestanden zijn toegevoegd, bijgewerkt of overgeslagen.

```text output
Info: Using ID '9a4f2c11-7e30-4f1a-8b10-12a4e8c9d001' for connections to the remote server.
Info: Adding virtual path (MijnApp-Prod/app_offline.htm).
Info: Updating file (MijnApp-Prod\bin\MijnApp.Web.dll).
Info: Updating file (MijnApp-Prod\Views\Home\Index.cshtml).
Info: Deleting file (MijnApp-Prod\app_offline.htm).
Total changes: 4 (1 added, 1 deleted, 2 updated, 0 parameters changed, 482310 bytes copied)
```

## Veelvoorkomende fouten

- `ERROR_FILE_IN_USE`: het proces `w3wp.exe` houdt een DLL vast. Gebruik `-enableRule:AppOffline` of stop de Application Pool kort vooraf.
- `ERROR_USER_UNAUTHORIZED` (HTTP 401): het deploy-account heeft geen IIS Manager-machtigingen op de doelsite of `EnableRemoteManagement` staat op `0`.
- `ERROR_CERTIFICATE_VALIDATION_FAILED`: het certificaat op poort 8172 is self-signed en wordt niet vertrouwd door de build-agent. Koppel een geldig intern CA-certificaat aan `WMSVC` in plaats van `-allowUntrusted` in productie te gebruiken.
- Productie-`web.config` overschreven: geen `-skip`-regel of aparte transformatie gebruikt, waardoor verbindingsreeksen verloren gaan.

## Controle achteraf

Controleer na de uitrol of `app_offline.htm` is verwijderd, de Application Pool actief is en de applicatie HTTP 200 teruggeeft.

```powershell safe
Test-Path "C:\inetpub\wwwroot\MijnApp\app_offline.htm"
Invoke-WebRequest -Uri "https://mijnapp.example.local/health" -UseBasicParsing |
  Select-Object StatusCode, StatusDescription
```

---
id: appdb-win-iis-output-caching-kernel-mode
title: IIS Output Caching (user-mode en kernel-mode) configureren voor snellere ASP.NET-sites
category: applicaties-databases
subcategory: Webservers
description: Legt uit hoe je IIS user-mode en kernel-mode output caching veilig configureert in web.config en applicationHost.config om CPU-belasting en responstijden te verlagen.
kind: procedure
platform: Windows Server / IIS
difficulty: gevorderd
tech: [IIS, HTTP.sys, ASP.NET, Output Caching, web.config]
tags: [iis, output-caching, kernel-mode-cache, user-mode-cache, http-sys, performance, caching, web-config, asp-net]
wp: [P2-K1-W3, B1-K3-W2]
related: [iis-website-installeren-beheren, iis-logbestanden-lezen-w3c-velden, config-bestanden-web-config-appsettings-valkuilen]
status: practice
errorcodes: []
source: Microsoft Learn IIS Output Caching | https://learn.microsoft.com/en-us/iis/configuration/system.webserver/caching/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Dynamische pagina's en veelgevraagde statische bestanden belasten bij hoge bezoekersaantallen zowel de IIS-workerprocessen (`w3wp.exe`) als de onderliggende database. Met IIS Output Caching sla je volledige HTTP-antwoorden op in het geheugen, zodat herhaalde verzoeken razendsnel worden afgehandeld zonder de applicatiecode opnieuw uit te voeren.

## Werking en kernbegrippen

IIS biedt twee lagen voor output caching: **user-mode caching** binnen het IIS-workerproces (`w3wp.exe`) en **kernel-mode caching** direct in de Windows-driver `HTTP.sys`. Kernel-mode caching is het snelst omdat verzoeken nooit een contextswitch naar user-mode nodig hebben, maar werkt niet bij gepersonaliseerde inhoud, Windows-authenticatie of antwoorden met `Set-Cookie`-headers. User-mode caching ondersteunt wel variatie op query-strings en HTTP-headers.

| Eigenschap | User-mode cache | Kernel-mode cache |
| --- | --- | --- |
| Uitvoeringslaag | IIS-workerproces (`w3wp.exe`) | Windows-kernel (`HTTP.sys`) |
| Snelheid en CPU-winst | Hoog | Zeer hoog (geen contextswitch) |
| Ondersteuning voor `varyByHeaders` | Ja | Nee |
| Werkt met authenticatie of cookies | Beperkt (instelbaar) | Nee (automatisch overgeslagen) |
| Geschikt voor | Semidynamische pagina's, catalogi | Publieke statische of onveranderlijke assets |

## Configuratie en commando's

Controleer eerst of de IIS-functies voor caching zijn geïnstalleerd en welke cacheprofielen momenteel actief zijn.

```powershell safe
Get-WindowsFeature Web-Stat-Compression, Web-Dyn-Compression, Web-Http-Tracing |
  Format-Table Name, InstallState
Get-WebConfigurationProperty -PSPath "IIS:\Sites\MijnSite" `
  -Filter "system.webServer/caching" -Name "enabled,enableKernelCache"
```

Configureer gerichte cachingregels per bestandsextensie in `web.config`. In dit voorbeeld worden `.aspx`-overzichtspagina's in user-mode gecachet met variatie op de query-string `categorie`, terwijl `.jpg`- en `.css`-bestanden in kernel-mode worden gecachet.

```xml change
<configuration>
  <system.webServer>
    <caching enabled="true" enableKernelCache="true">
      <profiles>
        <add extension=".aspx"
             policy="CacheUntilChange"
             kernelCachePolicy="DontCache"
             varyByQueryString="categorie"
             location="Server" />
        <add extension=".css"
             policy="CacheUntilChange"
             kernelCachePolicy="CacheUntilChange"
             duration="00:15:00" />
        <add extension=".jpg"
             policy="CacheUntilChange"
             kernelCachePolicy="CacheUntilChange"
             duration="00:30:00" />
      </profiles>
    </caching>
  </system.webServer>
</configuration>
```

Met `netsh http` inspecteer je direct welke URL's daadwerkelijk in de `HTTP.sys` kernel-cache staan en kun je de kernel-cache indien nodig legen.

```powershell admin
netsh http show cachestate
netsh http flush logbuffer
```

## Voorbeeld

Wanneer kernel-mode caching actief is en een bestand is opgevraagd, toont `netsh http show cachestate` de gecachete URI's met hun hit-count en vervaltijd.

```text output
Snapshot of HTTP response cache:
--------------------------------

URL: https://mijnsite.example.local:443/content/site.css
    Status code: 200
    HTTP verb: GET
    Cache policy type: UserInvalidates
    Creation time: 2026-12-09 14:10:04
    Hit count: 1482
    Entry size: 42180 bytes
```

## Veelvoorkomende fouten

- Kernel-caching inschakelen voor gepersonaliseerde pagina's die een `Authorization`- of `Set-Cookie`-header gebruiken; `HTTP.sys` weigert deze stilzwijgend te cachen, waardoor de verwachte versnelling uitblijft.
- `varyByQueryString="*"` gebruiken op endpoints met willekeurige parameters (zoals UTM-tags of timestamps), wat leidt tot een explosie van het geheugengebruik in `w3wp.exe`.
- Vergeten de maximale cachegrootte (`maxCacheSize` in `applicationHost.config`) te begrenzen op servers met weinig RAM.
- Wijzigingen in een database niet verwerken bij `CacheForTimePeriod`, waardoor gebruikers verouderde gegevens blijven zien totdat `duration` verloopt.

## Controle achteraf

Meet het effect van de cache via Performance Counters voor zowel de user-mode (`Web Service Cache`) als kernel-mode (`HTTP Service`) hit-ratio.

```powershell safe
Get-Counter -Counter @(
  "\Web Service Cache\URI Cache Hits %",
  "\Web Service Cache\Current URIs Cached",
  "\HTTP Service\CurrentUrisCached"
)
```

---
id: appdb-win-windows-services-nssm-winsw
title: Niet-native executables en scripts betrouwbaar als Windows-service draaien met NSSM of WinSW
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je Java-, Node.js-, Python- of Go-applicaties die geen Windows Service Control Manager ondersteunen stabiel als Windows-service draait met NSSM of WinSW.
kind: procedure
platform: Windows Server
difficulty: gemiddeld
tech: [Windows Services, NSSM, WinSW, PowerShell, XML]
tags: [windows-services, nssm, winsw, service-wrapper, daemon, logrotatie, auto-restart, applicatiebeheer]
wp: [P2-K1-W3, B1-K3-W1]
related: [appdb-win-event-viewer-applicatie-sources, appdb-win-procmon-applicatie-rechten-diagnose]
status: practice
errorcodes: []
source: WinSW Documentation | https://github.com/winsw/winsw | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel moderne backend-applicaties (zoals Node.js, Python, Java JAR's of Go-binaries) zijn geschreven als console-applicaties en implementeren de Windows Service Control Manager (SCM) API niet. Als je ze via `sc.exe create` registreert, stopt Windows ze direct met fout 1053. Met een service-wrapper zoals **WinSW** (Windows Service Wrapper) of **NSSM** (Non-Sucking Service Manager) draai je deze processen betrouwbaar op de achtergrond met automatische herstart en logrotatie.

## Werking en kernbegrippen

Een wrapper-executable draait als officiële Windows-service, handelt de `Start`- en `Stop`-signalen van de SCM af en beheert de eigenlijke applicatie als kindproces. Bovendien vangt de wrapper `stdout` en `stderr` af en schrijft deze naar geroteerde logbestanden, iets wat standaard Windows-services niet bieden.

| Kenmerk | WinSW | NSSM |
| --- | --- | --- |
| Configuratieformaat | Versiebeheerbaar XML-bestand naast `.exe` | Register-instellingen via CLI of GUI |
| Geschikt voor CI/CD en GitOps | Zeer goed (XML in repository) | Redelijk (via PowerShell-script) |
| Logrotatie (`stdout`/`stderr`) | Ingebouwd (grootte, datum, retentie) | Ingebouwd (grootte en tijd) |
| Graceful shutdown | `Ctrl+C` / `SIGTERM` met configureerbare timeout | `WM_CLOSE` / `Ctrl+C` met timeout |
| Onderhoudsstatus | Actief onderhouden (open source) | Stabiel, maar zelden bijgewerkt |

## Configuratie en commando's

### Optie 1: Declaratieve service met WinSW (aanbevolen)

Plaats `winsw.exe` in de applicatiemap, hernoem deze naar `mijn-api-service.exe` en maak een bijbehorend XML-bestand `mijn-api-service.xml` aan.

```xml change
<service>
  <id>MijnApiService</id>
  <name>Mijn Interne API Service</name>
  <description>Draait de Node.js backend API als Windows-service</description>
  <executable>C:\Program Files\nodejs\node.exe</executable>
  <arguments>C:\Apps\MijnApi\server.js</arguments>
  <workingdirectory>C:\Apps\MijnApi</workingdirectory>
  <env name="NODE_ENV" value="production" />
  <env name="PORT" value="3000" />
  <log mode="roll-by-size">
    <sizeThreshold>10240</sizeThreshold>
    <keepFiles>8</keepFiles>
  </log>
  <onfailure action="restart" delay="10 sec" />
  <stoptimeout>15 sec</stoptimeout>
</service>
```

Installeer en start de service vervolgens vanuit een verhoogde PowerShell-sessie. Koppel bij voorkeur een dedicated service-account of Group Managed Service Account (gMSA) in plaats van `LocalSystem`.

```powershell admin
Set-Location "C:\Apps\MijnApi"
.\mijn-api-service.exe install
sc.exe config MijnApiService obj= "NT AUTHORITY\NetworkService"
.\mijn-api-service.exe start
```

### Optie 2: Snelle registratie met NSSM

Wanneer je een bestaand script of binary zonder XML-configuratie wilt inrichten, configureer je alles via `nssm.exe`.

```powershell admin
$nssm = "C:\Tools\nssm\nssm.exe"
& $nssm install MijnPythonWorker "C:\Apps\Worker\venv\Scripts\python.exe" "C:\Apps\Worker\worker.py"
& $nssm set MijnPythonWorker AppDirectory "C:\Apps\Worker"
& $nssm set MijnPythonWorker AppStdout "C:\Logs\Worker\stdout.log"
& $nssm set MijnPythonWorker AppStderr "C:\Logs\Worker\stderr.log"
& $nssm set MijnPythonWorker AppRotateFiles 1
& $nssm set MijnPythonWorker AppRotateBytes 10485760
& $nssm start MijnPythonWorker
```

## Voorbeeld

WinSW geeft bij installatie en statuscontrole duidelijke terugkoppeling over de Windows-service.

```text output
2026-12-09 15:02:11,402 INFO  - Installing service 'Mijn Interne API Service (MijnApiService)'...
2026-12-09 15:02:11,618 INFO  - Service 'Mijn Interne API Service (MijnApiService)' was installed successfully.
2026-12-09 15:02:13,105 INFO  - Starting service 'Mijn Interne API Service (MijnApiService)'...
2026-12-09 15:02:13,490 INFO  - Service 'Mijn Interne API Service (MijnApiService)' started successfully.
```

## Veelvoorkomende fouten

- De service draait als `LocalSystem` terwijl de applicatie netwerkshares of database-authenticatie via Kerberos nodig heeft; gebruik een gMSA of domein-serviceaccount met minimale rechten.
- Relatieve paden gebruiken zonder `<workingdirectory>` of `AppDirectory` in te stellen, waardoor de applicatie opstart in `C:\Windows\System32` en configuratiebestanden niet vindt.
- Geen logrotatie instellen op `stdout`/`stderr`, waardoor één logbestand binnen enkele weken de hele C-schijf vult.
- Een te korte `stoptimeout` gebruiken bij applicaties die openstaande transacties moeten afronden, wat tot corrupte lokale state leidt.

## Controle achteraf

Verifieer dat de service de status `Running` heeft, het juiste kindproces draait en de logbestanden worden geschreven.

```powershell safe
Get-Service -Name MijnApiService | Format-Table Name, Status, StartType
Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Select-Object ProcessId, CommandLine
Get-ChildItem "C:\Apps\MijnApi\*.log" | Select-Object Name, Length, LastWriteTime
```

---
id: appdb-win-odbc-dsn-32-64-bit-beheer
title: System DSN's en ODBC-drivers (32-bit vs 64-bit) beheren en testen met PowerShell (Get-OdbcDsn)
category: applicaties-databases
subcategory: Databasebeheer
description: Legt uit hoe je 32-bit en 64-bit ODBC-drivers en System DSN's op Windows inventariseert, aanmaakt en test met PowerShell om architectuurconflicten te voorkomen.
kind: procedure
platform: Windows Server
difficulty: gemiddeld
tech: [ODBC, PowerShell, Wdac, SQL Server, System DSN]
tags: [odbc, dsn, system-dsn, 32-bit, 64-bit, get-odbcdsn, add-odbcdsn, drivers, powershell, databaseverbinding]
wp: [P2-K1-W3, B1-K3-W1]
related: [odbc-jdbc-connection-strings-beheer, applicatie-compatibiliteit-32-64-bit-runtimes, appdb-win-procmon-applicatie-rechten-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell Wdac Module | https://learn.microsoft.com/en-us/powershell/module/wdac/get-odbcdsn | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een van de meest voorkomende verbindingsfouten op Windows-applicatieservers is een mismatch tussen een 32-bit applicatie en een 64-bit ODBC System DSN (of omgekeerd). Met de ingebouwde PowerShell-module `Wdac` beheer, script en controleer je zowel 32-bit als 64-bit ODBC-drivers en DSN's zonder verwarring tussen de twee Windows ODBC Administrator-vensters.

## Werking en kernbegrippen

Op 64-bit Windows bestaan twee volledig gescheiden ODBC-registers en twee beheertools. Een 64-bit applicatie leest alleen 64-bit DSN's en 64-bit drivers; een 32-bit applicatie (zoals oudere ERP-clients, Excel 32-bit of een IIS Application Pool met `Enable 32-Bit Applications = True`) ziet uitsluitend 32-bit DSN's onder `WOW6432Node`.

| Aspect | 64-bit ODBC | 32-bit ODBC |
| --- | --- | --- |
| GUI-beheertool | `C:\Windows\System32\odbcad32.exe` | `C:\Windows\SysWOW64\odbcad32.exe` |
| Registerpad (System DSN) | `HKLM\SOFTWARE\ODBC\ODBC.INI` | `HKLM\SOFTWARE\WOW6432Node\ODBC\ODBC.INI` |
| PowerShell `-Platform` | `64-bit` | `32-bit` |
| Toepassing | Moderne .NET/IIS 64-bit services | Legacy 32-bit clients en 32-bit App Pools |

## Configuratie en commando's

Inventariseer eerst welke ODBC-drivers en bestaande DSN's op beide architecturen aanwezig zijn.

```powershell safe
Get-OdbcDriver -Platform All |
  Sort-Object Platform, Name |
  Format-Table Name, Platform, Version -AutoSize

Get-OdbcDsn -DsnType System -Platform All |
  Format-Table Name, DriverName, Platform, Attribute -AutoSize
```

Maak een nieuwe 64-bit System DSN aan voor SQL Server met versleutelde verbinding (`Encrypt=Yes`) en vertrouwde Windows-authenticatie (`Trusted_Connection=Yes`). Voor een 32-bit applicatie wijzig je simpelweg `-Platform "32-bit"` (mits de 32-bit driver is geïnstalleerd).

```powershell admin
Add-OdbcDsn -Name "ERP_Prod_DB" `
  -DriverName "ODBC Driver 18 for SQL Server" `
  -DsnType "System" `
  -Platform "64-bit" `
  -SetPropertyValue @(
    "Server=sql01.example.local,1433",
    "Database=ERP_Productie",
    "Trusted_Connection=Yes",
    "Encrypt=Yes",
    "TrustServerCertificate=No"
  )
```

Test de ODBC-verbinding direct vanuit PowerShell via `.NET System.Data.Odbc`. Let op dat je voor het testen van een 32-bit DSN een 32-bit PowerShell-sessie (`SysWOW64\WindowsPowerShell\v1.0\powershell.exe`) moet starten.

```powershell safe
$conn = New-Object System.Data.Odbc.OdbcConnection("DSN=ERP_Prod_DB;")
try {
    $conn.Open()
    $cmd = $conn.CreateCommand()
    $cmd.CommandText = "SELECT @@SERVERNAME AS ServerName, DB_NAME() AS DatabaseName;"
    $reader = $cmd.ExecuteReader()
    if ($reader.Read()) {
        Write-Output "Verbonden met $($reader['ServerName']) / $($reader['DatabaseName'])"
    }
} finally {
    $conn.Close()
}
```

## Voorbeeld

De uitvoer van `Get-OdbcDsn` en de verbindingstest laat direct zien of het juiste platform en de juiste driver worden gebruikt.

```text output
Name        DriverName                     Platform Attribute
----        ----------                     -------- ---------
ERP_Prod_DB ODBC Driver 18 for SQL Server  64-bit   {Database, Encrypt, Server, Trusted_Connection...}

Verbonden met SQL01 / ERP_Productie
```

## Veelvoorkomende fouten

- `IM014: The specified DSN contains an architecture mismatch between the Driver and Application`: de DSN is aangemaakt als 64-bit terwijl het applicatieproces 32-bit is (of andersom).
- Een User DSN aanmaken onder het eigen beheerdersaccount in plaats van een System DSN, waardoor een Windows-service of IIS Application Pool de DSN niet kan zien.
- De verouderde standaarddriver `SQL Server` (uit Windows zelf) gebruiken in plaats van `ODBC Driver 17/18 for SQL Server`, wat faalt bij TLS 1.2/1.3-handshakes.
- Bij ODBC Driver 18 vergeten dat `Encrypt=Yes` standaard aan staat, waardoor een self-signed SQL-certificaat zonder CA-vertrouwen wordt geweigerd.

## Controle achteraf

Controleer de exacte eigenschappen van de DSN in het register en bevestig dat de applicatie of service onder het eigen account verbinding kan maken.

```powershell safe
Get-OdbcDsn -Name "ERP_Prod_DB" -DsnType System -Platform "64-bit" |
  Select-Object -ExpandProperty Attribute
```

---
id: appdb-win-com-dcom-activex-legacy-beheer
title: Legacy COM+ en DCOM-applicaties op Windows Server beheren, rechten controleren en loggen
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je klassieke COM+-componenten en DCOM-servers op Windows Server inventariseert, toegangsrechten controleert en DCOM-fouten analyseert in Event Viewer.
kind: troubleshooting
platform: Windows Server
difficulty: gevorderd
tech: [COM+, DCOM, PowerShell, Component Services, Event Viewer]
tags: [com-plus, dcom, activex, legacy, clsid, appid, event-id-10016, component-services, rechten, windows-server]
wp: [B1-K3-W2, P2-K1-W3]
related: [applicatie-compatibiliteit-32-64-bit-runtimes, appdb-win-event-viewer-applicatie-sources, appdb-win-procmon-applicatie-rechten-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn DCOM Security | https://learn.microsoft.com/en-us/windows/win32/com/com-security-defaults | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel bedrijfskritische ERP-, boekhoud- en koppelingssystemen op Windows Server leunen nog op COM+-applicaties of externe DCOM-aanroepen. Na Windows-updates (zoals de DCOM-hardening voor CVE-2021-26414) of servermigraties ontstaan vaak vage `Access Denied`- of `Class not registered`-fouten. Met een gestructureerde controle op COM+-identiteiten, AppID-rechten en System-eventlogs los je deze storingen veilig op zonder de serverbeveiliging te verzwakken.

## Werking en kernbegrippen

Elke COM-component wordt geïdentificeerd door een **CLSID** (Class ID) en optioneel gegroepeerd onder een **AppID** (Application ID) in het register. **COM+**-applicaties draaien vaak in een eigen hostproces (`dllhost.exe`) met een geconfigureerde identiteit en transactiebeheer. **DCOM** (Distributed COM) gebruikt RPC over TCP-poort 135 plus dynamische hoge poorten en vereist sinds de Microsoft DCOM-hardening minimaal `RPC_C_AUTHN_LEVEL_PKT_INTEGRITY` op zowel client als server.

| Foutcode of Event ID | Betekenis | Typische oorzaak |
| --- | --- | --- |
| `0x80070005` (`E_ACCESSDENIED`) | Geen Launch/Activation of Access-rechten | Service-account mist DCOM-rechten op AppID |
| `0x80040154` (`REGDB_E_CLASSNOTREG`) | Klasse niet geregistreerd | DLL niet geregistreerd of 32-bit/64-bit mismatch |
| Event ID `10016` (DistributedCOM) | Geweigerde activatie voor specifieke CLSID/AppID | Ontbrekende Local/Remote Activation-machtiging |
| Event ID `10036` (DistributedCOM) | Onvoldoende authenticatieniveau bij DCOM-aanroep | Verouderde client ondersteunt geen Packet Integrity |

## Configuratie en commando's

Inventariseer eerst alle geregistreerde COM+-applicaties en hun geconfigureerde identiteit met het `COMAdmin.COMAdminCatalog` COM-object via PowerShell.

```powershell safe
$catalog = New-Object -ComObject COMAdmin.COMAdminCatalog
$apps = $catalog.GetCollection("Applications")
$apps.Populate()

$apps | ForEach-Object {
    [PSCustomObject]@{
        Name     = $_.Name
        Identity = $_.Value("Identity")
        Enabled  = $_.Value("IsEnabled")
        ID       = $_.Value("ID")
    }
} | Format-Table -AutoSize
```

Zoek gericht naar recente DCOM-fouten (Event ID 10016, 10028, 10036) in het Windows System-logboek en herleid de bijbehorende AppID in het register.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName      = 'System'
    ProviderName = 'Microsoft-Windows-DistributedCOM'
    Id           = 10016, 10028, 10036
} -MaxEvents 10 | Format-List TimeCreated, Id, Message

# Zoek de naam van een specifieke AppID op in het register
$appId = "{9CA88EE3-ACB7-47C8-AFC4-AB702511C276}"
Get-ItemProperty -Path "HKLM:\SOFTWARE\Classes\AppID\$appId" -ErrorAction SilentlyContinue |
  Select-Object "(default)", LocalService, RunAs
```

Als een COM+-applicatie vastloopt of een gewijzigde DLL moet herladen, kun je de specifieke COM+-applicatie veilig herstarten zonder de hele server te rebooten.

```powershell admin
$catalog = New-Object -ComObject COMAdmin.COMAdminCatalog
$catalog.ShutdownApplication("LegacyOrderBroker")
Start-Sleep -Seconds 2
$catalog.StartApplication("LegacyOrderBroker")
```

## Voorbeeld

De uitvoer van de COM+-inventarisatie en DCOM-loganalyse toont direct welke applicatie onder welk account draait en welke AppID een weigering veroorzaakt.

```text output
Name               Identity                 Enabled ID
----               --------                 ------- --
LegacyOrderBroker  EXAMPLE\svc_orderbroker  True    {4B1F9A21-3C10-4D22-8F01-9A8B7C6D5E4F}
System Application Interactive User         True    {02D4B3F1-FD88-11D1-960D-00805FC79235}

TimeCreated : 9-12-2026 13:44:12
Id          : 10016
Message     : The application-specific permission settings do not grant Local Activation permission
              for the COM Server application with CLSID {2593F8B9-4EAF-457C-B68A-50F6B8EA6B54}
              and APPID {15C20B67-12E7-4BB6-92BB-7AA0799D96F2} to the user EXAMPLE\svc_iis_app...
```

## Veelvoorkomende fouten

- Blindelings eigenaar worden van Windows-systeem-CLSID's en `Everyone` rechten geven om Event ID 10016 weg te werken; veel 10016-meldingen zijn onschuldig en door Microsoft gedocumenteerd als *by design*.
- Een 32-bit COM-DLL registreren met 64-bit `regsvr32.exe` in plaats van `C:\Windows\SysWOW64\regsvr32.exe`, waardoor de klasse onvindbaar blijft voor 32-bit clients.
- Het wachtwoord van het `Identity`-account van een COM+-applicatie wijzigen in Active Directory zonder het ook bij te werken in Component Services (`dcomcnfg`), waardoor de applicatie niet meer start.
- DCOM-hardening uitschakelen via `RequireIntegrityActivationAuthenticationLevel = 0`; deze tijdelijke bypass is door Microsoft definitief verwijderd uit recente Windows-updates.

## Controle achteraf

Controleer na het aanpassen van rechten of identiteit in `dcomcnfg` of het `dllhost.exe`-proces actief is en er geen nieuwe fouten in het System-log verschijnen.

```powershell safe
Get-Process -Name dllhost -ErrorAction SilentlyContinue |
  Select-Object Id, StartTime, WorkingSet64
Get-WinEvent -FilterHashtable @{
    LogName      = 'System'
    ProviderName = 'Microsoft-Windows-DistributedCOM'
    StartTime    = (Get-Date).AddMinutes(-10)
} -ErrorAction SilentlyContinue | Select-Object TimeCreated, Id, LevelDisplayName
```

---
id: appdb-win-event-viewer-applicatie-sources
title: Eigen applicatie-eventbronnen registreren en .NET/IIS-crashes analyseren in Windows Event Viewer
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je eigen Event Log-bronnen registreert voor maatwerkapplicaties en hoe je onverwachte .NET-, IIS- en applicatiecrashes gericht analyseert met PowerShell.
kind: troubleshooting
platform: Windows Server
difficulty: gemiddeld
tech: [Windows Event Viewer, PowerShell, .NET Runtime, IIS, Get-WinEvent]
tags: [event-viewer, event-log, get-winevent, dotnet-runtime, application-error, w3wp, crash-analyse, logging, windows-server]
wp: [B1-K3-W2, P2-K1-W3]
related: [iis-fouten-500-502-503-diagnose, appdb-win-windows-services-nssm-winsw, appdb-win-procmon-applicatie-rechten-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell Get-WinEvent | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-winevent | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een .NET-applicatie of IIS-workerproces onverwacht crasht voordat eigen tekstlogs zijn weggeschreven, is de Windows Event Viewer vaak de enige betrouwbare bron voor de exacte uitzondering en stacktrace. Daarnaast moeten eigen applicaties een geregistreerde Event Source hebben om veilig zonder beheerdersrechten naar het Application-logboek te mogen schrijven.

## Werking en kernbegrippen

Windows slaat applicatiegebeurtenissen op onder `Application` of in een eigen custom logboek. Een proces met standaard gebruikersrechten mag wel meldingen schrijven naar een **bestaande** bron, maar mag geen **nieuwe** bron aanmaken (daarvoor is schrijfrecht op `HKLM\SYSTEM\CurrentControlSet\Services\EventLog` nodig). Daarom registreert de beheerder of installer de bron vooraf. Bij een .NET-crash schrijft Windows meestal twee gekoppelde events vlak na elkaar: eerst `.NET Runtime` (Event ID `1026`) met de exception en stacktrace, direct gevolgd door `Application Error` (Event ID `1000`) met de crashende executable en foutmodule.

| Provider | Event ID | Betekenis | Waar let je op |
| --- | --- | --- | --- |
| `.NET Runtime` | `1026` | Onverwerkte .NET-exception | Exception-type en bovenste regels van de stacktrace |
| `Application Error` | `1000` | Procescrashes (access violation / crash) | `Faulting application`, `Faulting module`, exception code |
| `WAS` (System-log) | `5002` / `5009` | IIS App Pool gestopt of onverwacht beëindigd | Rapid-Fail Protection geactiveerd na 5 crashes |
| `ASP.NET` | `1309` | Onverwerkte webaanvraag-fout | URL, aanvraagpad en interne uitzondering |

## Configuratie en commando's

Registreer tijdens de uitrol een eigen Event Source (of een eigen custom logboek) vanuit een verhoogde PowerShell-sessie, zodat de applicatie daarna met minimale rechten kan loggen.

```powershell admin
$sourceName = "MijnBedrijfsApp"
$logName    = "Application"

if (-not [System.Diagnostics.EventLog]::SourceExists($sourceName)) {
    New-EventLog -LogName $logName -Source $sourceName
}

# Schrijf een testmelding om de registratie te verifiëren
Write-EventLog -LogName $logName -Source $sourceName `
  -EventId 1001 -EntryType Information `
  -Message "Eventbron MijnBedrijfsApp succesvol geregistreerd."
```

Analyseer .NET- en IIS-crashes van de afgelopen 24 uur snel met `Get-WinEvent` en een geoptimaliseerde `FilterHashtable`.

```powershell safe
$since = (Get-Date).AddHours(-24)

# .NET Runtime en Application Error crashes in het Application-log
Get-WinEvent -FilterHashtable @{
    LogName      = 'Application'
    ProviderName = '.NET Runtime', 'Application Error'
    Id           = 1026, 1000
    StartTime    = $since
} -ErrorAction SilentlyContinue |
  Select-Object TimeCreated, ProviderName, Id, Message |
  Format-List

# Gekoppelde IIS App Pool-crashes (WAS) in het System-log
Get-WinEvent -FilterHashtable @{
    LogName      = 'System'
    ProviderName = 'Microsoft-Windows-WAS'
    Id           = 5002, 5009, 5011
    StartTime    = $since
} -ErrorAction SilentlyContinue |
  Format-Table TimeCreated, Id, Message -Wrap
```

## Voorbeeld

De combinatie van Event ID `1026` en `1000` wijst direct de exacte oorzaak van een crashende IIS-applicatie aan.

```text output
TimeCreated  : 9-12-2026 11:22:08
ProviderName : .NET Runtime
Id           : 1026
Message      : Application: w3wp.exe
               Framework Version: v4.0.30319
               Description: The process was terminated due to an unhandled exception.
               Exception Info: System.UnauthorizedAccessException
                  at System.IO.FileStream.Init(String path, FileMode mode...)
                  at MijnApp.Services.ExportService.WriteTempFile()

TimeCreated  : 9-12-2026 11:22:08
ProviderName : Application Error
Id           : 1000
Message      : Faulting application name: w3wp.exe, version: 10.0.20348.1
               Faulting module name: KERNELBASE.dll, exception code: 0xe0434352
```

## Veelvoorkomende fouten

- De applicatie zelf bij eerste start een Event Source laten aanmaken terwijl deze als `IIS AppPool\MijnSite` of `NetworkService` draait; dit veroorzaakt direct een `SecurityException` bij het opstarten.
- Alleen naar `Application Error` (Event ID `1000`) kijken en de `0xe0434352`-code (generieke .NET CLR-exception) proberen te googelen, terwijl de echte foutmelding één seconde eerder in Event ID `1026` staat.
- Het verouderde `Get-EventLog` gebruiken op grote logboeken; `Get-WinEvent -FilterHashtable` filtert op kernelniveau en is ordes van grootte sneller.
- Een custom logboek aanmaken zonder maximale grootte (`Limit-EventLog`) in te stellen, waardoor oude crashes te snel worden overschreven.

## Controle achteraf

Controleer of de nieuwe Event Source in het register aanwezig is en of de testmelding zichtbaar is in Event Viewer.

```powershell safe
[System.Diagnostics.EventLog]::SourceExists("MijnBedrijfsApp")
Get-WinEvent -FilterHashtable @{
    LogName      = 'Application'
    ProviderName = 'MijnBedrijfsApp'
} -MaxEvents 5 | Format-Table TimeCreated, Id, LevelDisplayName, Message -AutoSize
```

---
id: appdb-win-procmon-applicatie-rechten-diagnose
title: ACCESS DENIED en ontbrekende DLL/register-fouten van applicaties opsporen met Process Monitor
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je met Sysinternals Process Monitor (Procmon) gericht bestands-, register- en DLL-fouten zoals ACCESS DENIED en NAME NOT FOUND opspoort zonder prestatieverlies.
kind: troubleshooting
platform: Windows / Windows Server
difficulty: gemiddeld
tech: [Process Monitor, Sysinternals, Windows, NTFS, Register]
tags: [procmon, process-monitor, sysinternals, access-denied, name-not-found, dll, register, troubleshooting, rechten]
wp: [B1-K3-W2, P2-K1-W3]
related: [appdb-win-event-viewer-applicatie-sources, appdb-win-com-dcom-activex-legacy-beheer, appdb-win-odbc-dsn-32-64-bit-beheer]
status: practice
errorcodes: []
source: Microsoft Learn Sysinternals Process Monitor | https://learn.microsoft.com/en-us/sysinternals/downloads/procmon | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Applicaties geven bij ontbrekende NTFS-rechten, verkeerde registersleutels of niet-gevonden DLL's vaak nietszeggende foutmeldingen zoals *"Er is een onverwachte fout opgetreden"* of *"Kan configuratie niet laden"*. Met Sysinternals Process Monitor (`Procmon64.exe`) leg je realtime vast welke bestanden en registersleutels een proces probeert te openen en zie je exact waar `ACCESS DENIED` of `NAME NOT FOUND` optreedt.

## Werking en kernbegrippen

Process Monitor gebruikt een tijdelijke kernel-filterdriver om alle bestands-, register-, proces- en netwerkactiviteit op het systeem te onderscheppen. Omdat een Windows-server tienduizenden events per seconde genereert, is **vooraf filteren** en **Drop Filtered Events** inschakelen essentieel om te voorkomen dat Procmon het werkgeheugen volschrijft.

| Result-status | Betekenis | Actie bij diagnose |
| --- | --- | --- |
| `ACCESS DENIED` | Proces-identiteit mist NTFS- of registerrechten | Controleer `User`-kolom en voeg minimaal benodigde ACL toe |
| `NAME NOT FOUND` | Bestand, DLL of registersleutel bestaat niet | Let op laatste poging na zoekpaden; vaak ontbrekende runtime of config |
| `PATH NOT FOUND` | Bovenliggende map bestaat niet | Maak benodigde werk- of tempmap aan met juiste rechten |
| `SHARING VIOLATION` | Bestand is vergrendeld door ander proces | Zoek concurrerend proces (bijv. antivirus of ander `w3wp.exe`) |
| `BUFFER OVERFLOW` | Normaal Windows-patroon bij lengte-opvraag | Geen echte fout; veilig negeren |

## Configuratie en commando's

Op productieservers kun je Procmon gecontroleerd vanaf de opdrachtregel starten met een vooraf opgeslagen filterconfiguratie (`.pmc`) en directe opslag naar schijf (`/BackingFile`), zodat het RAM-gebruik laag blijft.

```powershell admin
$procmon = "C:\Tools\Sysinternals\Procmon64.exe"
$logFile = "C:\Temp\trace_mijnapp.pml"

# Start trace op de achtergrond met backing file op schijf
Start-Process -FilePath $procmon -ArgumentList @(
    "/AcceptEula",
    "/Quiet",
    "/Minimized",
    "/BackingFile", $logFile
)

# Reproduceer de fout in de applicatie (bijvoorbeeld 15 seconden)
Start-Sleep -Seconds 15

# Stop de trace netjes zodat het .pml-bestand wordt afgesloten
& $procmon /Terminate
```

Exporteer het opgeslagen `.pml`-bestand daarna naar CSV om met PowerShell direct alle `ACCESS DENIED`-meldingen voor een specifiek proces te filteren.

```powershell safe
$procmon = "C:\Tools\Sysinternals\Procmon64.exe"
$csvFile = "C:\Temp\trace_mijnapp.csv"

& $procmon /OpenLog "C:\Temp\trace_mijnapp.pml" /SaveAs $csvFile /Quiet

Import-Csv -Path $csvFile |
  Where-Object { $_."Process Name" -eq "w3wp.exe" -and $_.Result -eq "ACCESS DENIED" } |
  Select-Object "Time of Day", "Process Name", Operation, Path, Result, Detail |
  Format-Table -AutoSize
```

Controleer vervolgens de daadwerkelijke NTFS-rechten op het gevonden pad met `icacls`.

```powershell safe
icacls "C:\ProgramData\MijnApp\Cache"
```

## Voorbeeld

Na het filteren van de CSV-export zie je in één oogopslag op welk pad het applicatieproces vastloopt en met welk gewenst toegangsniveau.

```text output
Time of Day    Process Name Operation  Path                                Result        Detail
-----------    ------------ ---------  ----                                ------        ------
16:04:12,418   w3wp.exe     CreateFile C:\ProgramData\MijnApp\Cache\1.tmp  ACCESS DENIED Desired Access: Generic Write, Disposition: OpenIf
16:04:12,419   w3wp.exe     RegOpenKey HKLM\SOFTWARE\MijnApp\License       ACCESS DENIED Desired Access: Read
```

## Veelvoorkomende fouten

- Procmon urenlang laten draaien zonder `/BackingFile` of zonder *Drop Filtered Events* aan te vinken; het virtuele geheugen loopt vol en de server wordt onbereikbaar.
- Elke `NAME NOT FOUND`-regel als oorzaak zien; Windows doorzoekt bij DLL-loading standaard meerdere paden voordat de juiste DLL wordt gevonden, wat tientallen normale `NAME NOT FOUND`-regels oplevert.
- Vergeten om in de GUI de kolom `User` (via *Select Columns*) toe te voegen, waardoor je niet ziet onder welke service- of AppPool-identiteit de geweigerde aanroep plaatsvond.
- Het `.pml`-bestand ruw afbreken door Procmon via Task Manager te beëindigen in plaats van `/Terminate` te gebruiken, waardoor de trace corrupt raakt.

## Controle achteraf

Pas uitsluitend het ontbrekende recht aan (bijvoorbeeld `Modify` op de specifieke cachemap voor `IIS AppPool\MijnSite`), herhaal de actie in de applicatie en verifieer in een korte nieuwe trace dat `ACCESS DENIED` is verdwenen en vervangen door `SUCCESS`.

```powershell safe
icacls "C:\ProgramData\MijnApp\Cache" | Select-String "IIS AppPool"
```

---
id: appdb-win-app-v-msix-app-attach-rds
title: Applicatievirtualisatie en MSIX App Attach gebruiken in RDS- en AVD-omgevingen
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe applicatievirtualisatie met MSIX App Attach (als opvolger van App-V) werkt om applicaties los van het golden image dynamisch aan te bieden in RDS en Azure Virtual Desktop.
kind: concept
platform: Windows Server / Azure Virtual Desktop
difficulty: gevorderd
tech: [MSIX App Attach, App-V, RDS, Azure Virtual Desktop, CimFS]
tags: [msix, msix-app-attach, app-v, rds, avd, applicatievirtualisatie, cimfs, vhdx, golden-image, vdi]
wp: [P2-K1-W3, P2-K2-W1]
related: [chocolatey-winget-intune-packaging, msiexec-silent-install-software-uitrol, appdb-win-winget-configuration-dsc-werkplek]
status: practice
errorcodes: []
source: Microsoft Learn MSIX App Attach | https://learn.microsoft.com/en-us/azure/virtual-desktop/app-attach-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In multi-session omgevingen zoals Remote Desktop Services (RDS) en Azure Virtual Desktop (AVD) wordt het beheren van één of meerdere *golden images* al snel onoverzichtelijk wanneer elke afdeling andere software nodig heeft. Met applicatievirtualisatie — en specifiek **MSIX App Attach** als moderne opvolger van Microsoft App-V — koppel je applicaties los van het besturingssysteem en mount je ze pas bij het aanmelden van de gebruiker.

## Werking en kernbegrippen

Bij traditionele installatie worden bestanden en registersleutels vast in het golden image gezet. Bij **MSIX App Attach** wordt een `.msix`-pakket eerst uitgepakt in een schijfcontainer (`.vhdx` of `.cim`, waarbij **CimFS** sneller mount en minder geheugen verbruikt). Deze container staat op een centrale SMB-share (zoals Azure Files of een Windows File Server). Zodra een gebruiker aanmeldt op een sessiehost, doorloopt Windows vier fasen: **Stage** (container mounten), **Register** (app beschikbaar maken voor de gebruiker), **Deregister** (bij afmelden) en **Destage** (container loskoppelen).

| Eigenschap | Microsoft App-V (legacy) | MSIX App Attach (modern) |
| --- | --- | --- |
| Levenscyclus | Uitgefaseerd (vervangen door MSIX) | Actief ontwikkeld door Microsoft |
| Pakketformaat | `.appv` met streaming-infrastructuur | `.msix` verpakt in `.cim` of `.vhdx` |
| Benodigde backend | App-V Management & Publishing Server | Alleen SMB-share + AVD/RDS-host |
| Ondertekening | Optioneel | Verplicht geldig code-signing certificaat |
| Bestandsformaat voorkeur | N.v.t. | CimFS (`.cim`) sneller dan VHDX op multi-session |

## Configuratie en commando's

Met de tool `msixmgr.exe` (van Microsoft) pak je een bestaand, digitaal ondertekend `.msix`-pakket uit naar een `.cim`- of `.vhdx`-container voor plaatsing op de centrale applicatieshare.

```powershell admin
# Pak een ondertekend MSIX-pakket uit naar een VHDX-image van 512 MB
.\msixmgr.exe -Unpack `
  -packagePath "C:\Packages\MijnApp_1.4.0.0_x64.msix" `
  -destination "C:\AppAttach\MijnApp_1.4.0.0.vhdx" `
  -applyacls `
  -create `
  -vhdSize 512 `
  -filetype "vhdx" `
  -rootDirectory "apps"
```

Op een test-sessiehost controleer je handmatig of het code-signing certificaat wordt vertrouwd en of het MSIX-pakket correct kan worden geregistreerd voor de huidige gebruiker.

```powershell safe
# Controleer het code-signing certificaat van het MSIX-pakket
Get-AuthenticodeSignature -FilePath "C:\Packages\MijnApp_1.4.0.0_x64.msix" |
  Select-Object Status, SignerCertificate

# Controleer geregistreerde MSIX-pakketten voor de huidige sessie
Get-AppxPackage -Name "*MijnApp*" |
  Select-Object Name, Version, PackageFullName, InstallLocation
```

## Voorbeeld

Na het succesvol uitpakken en controleren van de handtekening bevestigt `msixmgr.exe` dat de ACL's zijn toegepast en het image klaarstaat voor koppeling aan een hostpool.

```text output
Successfully created the VHDX file: C:\AppAttach\MijnApp_1.4.0.0.vhdx
Unpacking package MijnApp_1.4.0.0_x64.msix to \apps\MijnApp_1.4.0.0_x64__8wekyb3d8bbwe
Applied ACLs to unpacked package directory.
Finished unpacking packages to: C:\AppAttach\MijnApp_1.4.0.0.vhdx

Status : Valid
Name   : MijnApp
Version: 1.4.0.0
```

## Veelvoorkomende fouten

- Het code-signing certificaat waarmee het `.msix`-pakket is ondertekend niet uitrollen naar `Trusted People` (of `Trusted Root Certification Authorities`) op alle sessiehosts, waardoor staging direct mislukt.
- De sessiehost-computeraccounts (of de AVD-service) geen leesrechten geven op de SMB-share waar de `.cim`/`.vhdx`-bestanden staan; gebruikersrechten alleen zijn niet genoeg voor het mounten.
- `-applyacls` vergeten bij `msixmgr.exe -Unpack`, waardoor de container onjuiste bestandsrechten krijgt en de applicatie niet mag starten.
- Legacy-applicaties die kerneldrivers of Windows-services installeren proberen om te zetten naar MSIX; deze horen in het golden image of in een aparte installatielaag.

## Controle achteraf

Controleer op de sessiehost in Event Viewer onder `Applications and Services Logs > Microsoft > Windows > AppXDeployment-Server > Operational` of staging en registratie foutloos verlopen.

```powershell safe
Get-WinEvent -LogName "Microsoft-Windows-AppXDeploymentServer/Operational" -MaxEvents 10 |
  Select-Object TimeCreated, Id, LevelDisplayName, Message |
  Format-Table -Wrap
```

---
id: appdb-win-chocolatey-interne-repository
title: Interne Chocolatey-pakketrepository (NuGet/ProGet) opzetten voor offline softwarebeheer
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je Chocolatey koppelt aan een eigen interne NuGet-feed (zoals ProGet, Nexus of Azure Artifacts) en de publieke community-repository uitschakelt voor veilig offline softwarebeheer.
kind: procedure
platform: Windows / Windows Server
difficulty: gemiddeld
tech: [Chocolatey, NuGet, ProGet, PowerShell, Softwarebeheer]
tags: [chocolatey, choco, nuget, proget, interne-repository, offline, package-management, software-uitrol, beveiliging]
wp: [P2-K1-W3, B1-K3-W1]
related: [chocolatey-winget-intune-packaging, msiexec-silent-install-software-uitrol, winget-softwarebeheer]
status: practice
errorcodes: []
source: Chocolatey Documentation Internalize Packages | https://docs.chocolatey.org/en-us/guides/organizations/organizational-deployment-guide | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In productie- en bedrijfsnetwerken is rechtstreeks software installeren vanaf de publieke Chocolatey Community Repository riskant vanwege rate-limiting, ontbrekende internettoegang op servers en supply-chain risico's. Door een eigen interne NuGet v2/v3-repository (zoals ProGet, Sonatype Nexus of Chocolatey Simple Server) in te richten en pakketten te internaliseren, houd je volledige controle over goedgekeurde versies en downloads.

## Werking en kernbegrippen

Chocolatey bouwt voort op het NuGet-pakketformaat (`.nupkg`). Publieke community-pakketten bevatten vaak een PowerShell-installatiescript dat tijdens installatie de echte `.msi` of `.exe` van internet downloadt. Bij **internaliseren** verpak je de installer (`.msi`/`.exe`) direct in het `.nupkg`-bestand of host je deze op een interne HTTPS-server, waarna je het pakket pusht naar je eigen feed. Op alle clients schakel je de publieke bron uit en stel je uitsluitend de interne bron in.

| Onderdeel | Publieke feed (standaard) | Interne repository (enterprise) |
| --- | --- | --- |
| Beschikbaarheid | Afhankelijk van internet en rate-limits | Volledig lokaal en offline bruikbaar |
| Installer-herkomst | Externe leveranciers-URL's | Ingesloten in `.nupkg` of interne fileshare |
| Versiebeheer en goedkeuring | Direct nieuwste community-versie | Alleen geteste, goedgekeurde versies |
| Authenticatie | Geen | API-key voor push; NTLM/Basic/API-key voor pull |

## Configuratie en commando's

Configureer op beheerde Windows-servers en werkplekken de bronnen van Chocolatey zodat de publieke bron wordt uitgeschakeld en alleen de interne ProGet- of NuGet-feed actief blijft.

```powershell admin
# Controleer huidige bronnen
choco source list

# Schakel de publieke community-repository uit
choco source disable --name="chocolatey"

# Voeg de interne bedrijfsrepository toe met hoge prioriteit
choco source add --name="intern-repo" `
  --source="https://packages.example.local/nuget/chocolatey-prod/" `
  --priority=1
```

Bouw een eigen intern pakket (met een lokale `.msi` in de map `tools\`) en push het naar de interne repository met behulp van een API-key.

```powershell change
# Maak een pakketstructuur aan en verpak de .nuspec met lokale installer
Set-Location "C:\Build\ChocoPackages\mijn-tool"
choco pack .\mijn-tool.nuspec

# Stel eenmalig de API-key in voor de interne feed (vervang <api-key>)
choco apikey --source="https://packages.example.local/nuget/chocolatey-prod/" --key="<api-key>"

# Push het verpakte .nupkg naar de interne repository
choco push .\mijn-tool.2.1.0.nupkg --source="https://packages.example.local/nuget/chocolatey-prod/"
```

Installeer het pakket vervolgens op een doelmachine vanuit de interne repository.

```powershell admin
choco install mijn-tool --version=2.1.0 --yes --no-progress
```

## Voorbeeld

Na het uitschakelen van de publieke bron en het pushen van het eigen pakket toont `choco source list` en `choco search` uitsluitend de interne feed.

```text output
Chocolatey v2.3.0
chocolatey - https://community.chocolatey.org/api/v2/ [Disabled] | Priority 0
intern-repo - https://packages.example.local/nuget/chocolatey-prod/ | Priority 1

mijn-tool 2.1.0 [Approved]
1 packages found.
```

## Veelvoorkomende fouten

- Een pakket van de community-feed kopiëren naar de interne feed zonder de externe download-URL in `tools\chocolateyinstall.ps1` te vervangen, waardoor offline servers alsnog falen tijdens installatie.
- De publieke bron `chocolatey` niet uitschakelen, waardoor clients bij een ontbrekend intern pakket ongemerkt terugvallen op internet en tegen HTTP 429 rate-limits aanlopen.
- Een HTTP-feed zonder TLS gebruiken of een zelfondertekend certificaat gebruiken dat niet in de Windows Root CA-store staat.
- De API-key voor `choco push` hardcoden in gedeelde scripts in plaats van een CI/CD-secret of Windows Credential Manager te gebruiken.

## Controle achteraf

Controleer op een doelmachine dat alleen de interne bron actief is, dat de verwachte pakketversie is geïnstalleerd en dat er geen verbinding naar internet nodig is.

```powershell safe
choco source list
choco list --local-only
```

---
id: appdb-win-winget-configuration-dsc-werkplek
title: Ontwikkel- en applicatieomgevingen declaratief inrichten met winget configure (DSC)
category: applicaties-databases
subcategory: Applicatiebeheer
description: Legt uit hoe je met winget configure en een YAML-configuratiebestand (PowerShell DSC) een complete Windows-werkplek of ontwikkelomgeving herhaalbaar en idempotent inricht.
kind: procedure
platform: Windows 10 / Windows 11
difficulty: gemiddeld
tech: [WinGet, PowerShell DSC, YAML, Windows, Applicatiebeheer]
tags: [winget, winget-configure, dsc, yaml, werkplekbeheer, declaratief, idempotent, automatisering, developer-setup]
wp: [P2-K1-W3, P2-K2-W1]
related: [winget-softwarebeheer, chocolatey-winget-intune-packaging, appdb-win-chocolatey-interne-repository]
status: practice
errorcodes: []
source: Microsoft Learn WinGet Configuration | https://learn.microsoft.com/en-us/windows/package-manager/configuration/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het handmatig installeren van SDK's, editors, databaseclients, Windows-onderdelen en omgevingsinstellingen op nieuwe werkplekken kost veel tijd en leidt tot onderlinge verschillen ("op mijn machine werkt het wel"). Met `winget configure` leg je de gewenste eindstatus van een werkplek of applicatieomgeving vast in één leesbaar YAML-bestand dat gebruikmaakt van PowerShell Desired State Configuration (DSC).

## Werking en kernbegrippen

Een WinGet-configuratiebestand (`configuration.dsc.yaml`) beschrijft **wat** er aanwezig moet zijn, niet met welke losse stappen het geïnstalleerd moet worden. De verwerking is **idempotent**: als een pakket of Windows-instelling al in de gewenste staat staat, slaat `winget configure` die stap over. Het bestand bevat twee hoofdsecties: `assertions` (voorwaarden zoals minimale OS-versie) en `resources` (pakketten, Windows-features of instellingen via DSC-modules).

| YAML-sectie of veld | Functie | Voorbeeld |
| --- | --- | --- |
| `assertions` | Controleert randvoorwaarden vooraf | Minimale Windows-versie controleren |
| `resources` | Definieert de gewenste staat | Pakketten, registerwaarden, Git-clones |
| `directives.allowPrerelease` | Staat prerelease DSC-modules toe | `true` voor nieuwere WinGet DSC-resources |
| `dependsOn` | Bepaalt uitvoervolgorde tussen resources | Wacht op installatie van Git voor `git clone` |
| `Microsoft.WinGet.DSC/WinGetPackage` | Installeert of verifieert een WinGet-pakket | `Microsoft.VisualStudioCode`, `Git.Git` |

## Configuratie en commando's

Maak een declaratief bestand `dev-omgeving.dsc.yaml` aan in je project- of beheerrepository.

```yaml change
# yaml-language-server: $schema=https://aka.ms/configuration-dsc-schema/0.2
properties:
  configurationVersion: 0.2.0
  assertions:
    - resource: Microsoft.Windows.Developer/OsVersion
      directives:
        description: Controleer minimaal Windows 10/11 build 19041
        allowPrerelease: true
      settings:
        MinVersion: "10.0.19041"
  resources:
    - resource: Microsoft.Windows.Developer/DeveloperMode
      directives:
        description: Schakel Windows Developer Mode in
        allowPrerelease: true
      settings:
        Ensure: Present

    - resource: Microsoft.WinGet.DSC/WinGetPackage
      id: git
      directives:
        description: Installeer Git voor Windows
      settings:
        id: Git.Git
        source: winget
        ensure: Present

    - resource: Microsoft.WinGet.DSC/WinGetPackage
      id: vscode
      directives:
        description: Installeer Visual Studio Code
      settings:
        id: Microsoft.VisualStudioCode
        source: winget
        ensure: Present

    - resource: Microsoft.WinGet.DSC/WinGetPackage
      id: ssms
      directives:
        description: Installeer SQL Server Management Studio
      settings:
        id: Microsoft.SQLServerManagementStudio
        source: winget
        ensure: Present
```

Valideer het configuratiebestand eerst op syntaxfouten, controleer de huidige afwijking met `test` en pas de configuratie daarna toe.

```powershell safe
# Controleer de YAML-syntax en het schema zonder iets te wijzigen
winget configure validate --file .\dev-omgeving.dsc.yaml

# Test of het systeem al voldoet aan de gewenste eindstatus
winget configure test --file .\dev-omgeving.dsc.yaml
```

```powershell admin
# Pas de configuratie toe (zonder interactieve bevestiging voor automatisering)
winget configure --file .\dev-omgeving.dsc.yaml --accept-configuration-agreements
```

## Voorbeeld

Bij het uitvoeren toont `winget configure` per resource of de configuratie is toegepast of al in de gewenste staat verkeerde.

```text output
Assert :: Microsoft.Windows.Developer/OsVersion [Controleer minimaal Windows 10/11 build 19041]
  Assertion passed.
Apply :: Microsoft.Windows.Developer/DeveloperMode [Schakel Windows Developer Mode in]
  Configuration unit already in desired state.
Apply :: Microsoft.WinGet.DSC/WinGetPackage [Installeer Git voor Windows]
  Configuration successfully applied.
Apply :: Microsoft.WinGet.DSC/WinGetPackage [Installeer Visual Studio Code]
  Configuration successfully applied.
Apply :: Microsoft.WinGet.DSC/WinGetPackage [Installeer SQL Server Management Studio]
  Configuration successfully applied.
Configuration has been successfully applied.
```

## Veelvoorkomende fouten

- `winget configure` uitvoeren zonder beheerdersrechten wanneer een resource `DeveloperMode`, Windows-features of machine-wide installers vereist, wat leidt tot een UAC-fout of weigering.
- Een verouderde versie van App Installer / WinGet op de werkplek hebben waarin `winget configure` nog niet beschikbaar is; werk eerst bij via de Microsoft Store of een MSIX-bundle.
- Verkeerde hoofdlettergevoelige pakket-ID's opgeven; verifieer altijd eerst de exacte `Id` met `winget search`.
- PowerShell Execution Policy die op `Restricted` staat waardoor DSC-modules uit de PowerShell Gallery niet geladen kunnen worden.

## Controle achteraf

Voer `winget configure test` opnieuw uit om te bevestigen dat alle resources in de gewenste staat staan (exitcode 0 en geen afwijkingen).

```powershell safe
winget configure test --file .\dev-omgeving.dsc.yaml
winget list --id Git.Git
```
