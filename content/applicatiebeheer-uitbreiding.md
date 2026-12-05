---
id: msiexec-silent-install-software-uitrol
title: Software stil installeren en uitrollen met msiexec
category: applicaties-databases
subcategory: Applicatiebeheer
description: MSI-pakketten stil installeren, aanpassen met properties en transforms, uitgebreid loggen en deinstalleren met msiexec.exe voor geautomatiseerde software-uitrol op Windows.
kind: procedure
platform: Windows 10/11, Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows, MSI, PowerShell, CMD]
tags: [msiexec, msi, silent install, unattended install, stille installatie, software uitrol, software deployment, qn, qb, norestart, msi logging, exitcode 1603, exitcode 3010, exitcode 1618, mst, transform, productcode, deinstalleren, uninstall, Start-Process, windows installer]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [winget-softwarebeheer, applicatie-installatie-advies-checklist, licentiebeheer-software-inventaris, exitcodes-foutafhandeling, windows-foutcodes-hresult-win32]
rights: Lokale administratorrechten (verhoogde prompt of SYSTEM-account bij uitrol)
status: official
errorcodes: [1602, 1603, 1618, 1619, 3010]
source: Microsoft Learn - msiexec | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/msiexec | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - MsiExec.exe and InstMsi.exe error messages | https://learn.microsoft.com/en-us/windows/win32/msi/error-codes | official | niet live gecontroleerd (2026-12)
---
## Doel

Met `msiexec.exe` (Windows Installer) installeer, repareer en verwijder je `.msi`-pakketten zonder interactie van de gebruiker (*silent* of *unattended*). Dit is de standaardmethode voor geautomatiseerde software-uitrol via scripts, Group Policy, Intune, SCCM/MECM of een RMM-tool.

## Belangrijkste schakelopties

| Optie | Betekenis |
| --- | --- |
| `/i <bestand.msi>` | Installeert of configureert een MSI-pakket |
| `/x <bestand.msi of {GUID}>` | Deinstalleert het pakket op basis van het MSI-bestand of de ProductCode |
| `/fa <bestand.msi>` | Repareert alle bestanden van een bestaande installatie |
| `/qn` | Volledig stil (*quiet, no UI*): geen vensters of meldingen |
| `/qb` | Basis-UI: toont alleen een voortgangsbalk, geen gebruikersinvoer |
| `/norestart` | Voorkomt dat Windows automatisch herstart na installatie |
| `/l*v <pad.log>` | Schrijft een uitgebreid (*verbose*) logbestand voor foutanalyse |
| `TRANSFORMS=<bestand.mst>` | Past een transform-bestand (`.mst`) toe met bedrijfsinstellingen |
| `ALLUSERS=1` | Installeert de applicatie voor alle gebruikers op de computer |

> [!TIP] Gebruik bij geautomatiseerde uitrol altijd `/qn /norestart` in combinatie met `/l*v`. Zonder logbestand is foutcode `1603` achteraf vrijwel niet te verklaren.

## Stille installatie uitvoeren (CMD en PowerShell)

### Installeren vanuit CMD

```cmd change admin
msiexec /i "C:\Install\7z2408-x64.msi" /qn /norestart /l*v "C:\Temp\7zip-install.log"
```

Met extra publieke MSI-properties (altijd in HOOFDLETTERS) of een transform-bestand (`.mst`):

```cmd change admin
msiexec /i "\\srv-files01\software$\AppX\AppX.msi" TRANSFORMS="\\srv-files01\software$\AppX\Bedrijf.mst" ALLUSERS=1 /qn /norestart /l*v "C:\Temp\AppX-install.log"
```

### Installeren vanuit PowerShell met exitcode-controle

In PowerShell is `Start-Process` met `-Wait` en `-PassThru` betrouwbaarder dan een losse aanroep, omdat PowerShell anders direct doorgaat terwijl `msiexec.exe` nog op de achtergrond bezig is.

```powershell change admin
$msiPad = 'C:\Install\7z2408-x64.msi'
$logPad = 'C:\Temp\7zip-install.log'
$argumenten = "/i `"$msiPad`" /qn /norestart /l*v `"$logPad`""

$proces = Start-Process -FilePath 'msiexec.exe' -ArgumentList $argumenten -Wait -PassThru
Write-Host "Exitcode: $($proces.ExitCode)"

if ($proces.ExitCode -notin @(0, 3010)) {
    Write-Error "Installatie mislukt met exitcode $($proces.ExitCode). Controleer $logPad."
}
```

## ProductCode opzoeken en stil deinstalleren

Om software te verwijderen zonder het originele `.msi`-bestand bij de hand te hebben, gebruik je de **ProductCode** (een GUID tussen accolades). Je vindt deze in het Windows-register onder de `Uninstall`-sleutels.

```powershell safe
$paden = @(
    'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'
)

Get-ItemProperty -Path $paden -ErrorAction SilentlyContinue |
    Where-Object { $_.DisplayName -like '*7-Zip*' } |
    Select-Object DisplayName, DisplayVersion, PSChildName, UninstallString
```

Verwijder het pakket vervolgens stil met de gevonden GUID:

```cmd change admin
msiexec /x {23170F69-40C1-2702-2408-000001000000} /qn /norestart /l*v "C:\Temp\7zip-uninstall.log"
```

> [!WAARSCHUWING] Verwijder nooit een pakket op basis van een niet-gecontroleerde GUID op een productieserver. Controleer eerst via `DisplayName` en `DisplayVersion` of het om het juiste pakket gaat.

## Voorbeelduitvoer

Voorbeelduitvoer van het opzoeken van de ProductCode in PowerShell (fictieve versie/GUID):

```text output
DisplayName       DisplayVersion PSChildName                            UninstallString
-----------       -------------- -----------                            ---------------
7-Zip 24.08 (x64) 24.08.00.0     {23170F69-40C1-2702-2408-000001000000} MsiExec.exe /I{23170F69-40C1-2702-2408-000001000000}
```

Fragment uit een MSI-logbestand (`/l*v`) bij een geslaagde installatie:

```text output
MSI (s) (4C:A8) [10:14:22:318]: Product: 7-Zip 24.08 (x64) -- Installation completed successfully.
MSI (s) (4C:A8) [10:14:22:320]: Windows Installer installed the product. Product Name: 7-Zip 24.08 (x64). Product Version: 24.08.00.0. Product Language: 1033. Manufacturer: Igor Pavlov. Installation success or error status: 0.
```

## Veelvoorkomende foutcodes en oorzaken

| Exitcode | Betekenis | Meest waarschijnlijke oorzaak en oplossing |
| --- | --- | --- |
| `0` | Geslaagd | Installatie zonder fouten afgerond |
| `3010` | Geslaagd, herstart vereist | Bestanden waren in gebruik; plan een herstart buiten werktijd |
| `1602` | Geannuleerd door gebruiker | Installatie onderbroken of vereiste voorwaarde niet akkoord |
| `1603` | Fatale fout tijdens installatie | Algemene fout: te weinig rechten, bestand vergrendeld, oude versie aanwezig of ontbrekende prerequisite. Zoek in het logbestand naar `Return value 3` |
| `1618` | Andere installatie actief | Windows Installer draait al (bijv. Windows Update of andere MSI). Wacht en probeer opnieuw |
| `1619` | Pakket kan niet worden geopend | Pad klopt niet, aanhalingstekens ontbreken bij spaties, of het SYSTEM-account heeft geen leesrechten op de netwerkshare |

### Snel zoeken in een groot MSI-logbestand

Een verbose MSI-log kan duizenden regels lang zijn. Zoek gericht naar `Return value 3` (de exacte actie die faalde) en lees de 15 regels erboven:

```powershell safe
Select-String -Path 'C:\Temp\AppX-install.log' -Pattern 'Return value 3' -Context 15,2
```

## Veelvoorkomende fouten bij uitrol

- **Uitrol via netwerkshare faalt met 1619.** Als de installatie onder het lokale `SYSTEM`-account draait (zoals bij GPO of Intune), heeft niet de gebruiker maar het **computeraccount** (bijv. `DOMAIN\PC-01$` of `Domain Computers`) leesrechten nodig op de share en NTFS-map.
- **Spaties in paden niet tussen aanhalingstekens.** Zonder dubbele aanhalingstekens ziet `msiexec` het pad na de spatie als ongeldige parameter en toont de helptekst.
- **EXE-installer in plaats van MSI.** Een `.exe`-bestand werkt niet met `msiexec`. Controleer of de leverancier een MSI aanbiedt of zoek de stille schakelopties van de EXE op (zoals `/S`, `/silent` of `/verysilent`, afhankelijk van de installer-engine).

## Controle achteraf

1. Controleer of de exitcode `0` of `3010` is.
2. Controleer of de applicatie zichtbaar is in het register (`Uninstall`-sleutel) met het juiste versienummer.
3. Controleer of het logbestand eindigt op `Installation success or error status: 0` (of `3010`).
4. Start de applicatie eenmaal als gewone gebruiker om te testen of er geen onverwachte activatie-, firewall- of rechtenmelding verschijnt.

---
id: iis-website-installeren-beheren
title: IIS installeren en een website beheren op Windows Server
category: applicaties-databases
subcategory: Webservers
description: Internet Information Services (IIS) installeren op Windows Server, een Application Pool en website aanmaken, HTTP/HTTPS-bindings configureren en veelvoorkomende fouten zoals 403 en 503 oplossen.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [IIS, Windows Server, PowerShell, HTTP/HTTPS]
tags: [iis, internet information services, webserver, website, app pool, application pool, binding, https, tls, certificaat, WebAdministration, IISAdministration, Install-WindowsFeature, Web-Server, iisreset, W3SVC, inetpub, wwwroot, host header, poort 80, poort 443]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W2]
related: [windows-server-rollen-installeren, linux-webserver-apache-nginx, tls-certificaten-openssl, windows-firewall-regels, http-statuscodes-rest]
rights: Lokale administratorrechten op de Windows Server
status: official
errorcodes: [403, 404, 500, 503]
source: Microsoft Learn - IIS Administration Overview | https://learn.microsoft.com/en-us/iis/manage/ | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - WebAdministration PowerShell Module | https://learn.microsoft.com/en-us/powershell/module/webadministration/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Internet Information Services (IIS) is de ingebouwde webserverrol van Windows Server. Je gebruikt IIS om webapplicaties (zoals ASP.NET, statische sites of interne beheerportalen) te hosten, te scheiden per Application Pool en te beveiligen met HTTPS-certificaten.

## Kernbegrippen in IIS

| Begrip | Uitleg |
| --- | --- |
| **Site (Website)** | Een logische website met een fysieke rootmap (bijv. `C:\inetpub\intranet`) en een of meer bindings |
| **Binding** | Combinatie van protocol (`http`/`https`), IP-adres, poort (`80`/`443`) en optioneel een hostname (*host header*) |
| **Application Pool** | Geisoleerd werkproces (`w3wp.exe`) waaronder een of meer websites draaien, met een eigen identiteit en .NET-instelling |
| **W3SVC** | De Windows-service *World Wide Web Publishing Service* die IIS aanstuurt |

## Stap 1: IIS-rol en beheertools installeren

Installeer de webserverrol inclusief de grafische IIS Manager en de PowerShell-beheertools.

```powershell change admin
Install-WindowsFeature -Name Web-Server -IncludeManagementTools
```

Controleer of de service `W3SVC` draait:

```powershell safe
Get-Service -Name W3SVC
```

## Stap 2: Map, Application Pool en website aanmaken

Maak een eigen map en een eigen Application Pool aan in plaats van alles in de `Default Web Site` te plaatsen. Zo blijft een crash of configuratiefout geisoleerd.

```powershell change admin
Import-Module WebAdministration

# 1. Fysieke map en testpagina aanmaken
New-Item -Path 'C:\inetpub\intranet' -ItemType Directory -Force
Set-Content -Path 'C:\inetpub\intranet\index.html' -Value '<h1>Intranet testpagina</h1>' -Encoding UTF8

# 2. Eigen Application Pool aanmaken
New-WebAppPool -Name 'AppPool-Intranet'

# 3. Website aanmaken op poort 80 met host header
New-Website -Name 'Intranet' `
    -PhysicalPath 'C:\inetpub\intranet' `
    -ApplicationPool 'AppPool-Intranet' `
    -Port 80 `
    -HostHeader 'intranet.contoso.local'
```

> [!LET OP] De standaard `Default Web Site` luistert al op poort 80 zonder host header. Als je een nieuwe site op poort 80 maakt zonder unieke host header of eigen IP-adres, ontstaat er een poortconflict en start de nieuwe site niet.

## Stap 3: HTTPS-binding en certificaat koppelen

Voor productieomgevingen schakel je altijd HTTPS in op poort 443. Zorg dat het TLS-certificaat met private key al in het machine-certificaatarchief staat (`Cert:\LocalMachine\My` of `Cert:\LocalMachine\WebHosting`).

Zoek eerst de `Thumbprint` van het certificaat op:

```powershell safe
Get-ChildItem -Path Cert:\LocalMachine\My | Select-Object Subject, Thumbprint, NotAfter
```

Voeg een HTTPS-binding toe met SNI (`-SslFlags 1`, zodat meerdere HTTPS-sites hetzelfde IP-adres kunnen delen) en koppel het certificaat:

```powershell change admin
New-WebBinding -Name 'Intranet' -Protocol https -Port 443 -HostHeader 'intranet.contoso.local' -SslFlags 1

$cert = Get-ChildItem -Path Cert:\LocalMachine\My | Where-Object { $_.Subject -like '*intranet.contoso.local*' } | Select-Object -First 1
$binding = Get-WebBinding -Name 'Intranet' -Protocol https -Port 443 -HostHeader 'intranet.contoso.local'
$binding.AddSslCertificate($cert.Thumbprint, 'My')
```

> [!VERIFIEER] In nieuwere omgevingen gebruikt Microsoft ook de module `IISAdministration` (`New-IISSite`, `New-IISSiteBinding`) naast `WebAdministration`. Controleer op Windows Server 2022/2025 welke module standaard aanwezig is als een script een cmdlet niet vindt.

## Stap 4: Status bekijken en beheren

Alle websites en Application Pools met status bekijken:

```powershell safe
Get-Website | Select-Object Name, State, PhysicalPath
Get-ChildItem IIS:\AppPools | Select-Object Name, State
```

Een enkele Application Pool herstarten (*recyclen*) zonder andere websites op dezelfde server te onderbreken:

```powershell change admin
Restart-WebAppPool -Name 'AppPool-Intranet'
```

De volledige IIS-service herstarten (alle websites op de server zijn kort onbereikbaar):

```cmd danger admin
iisreset
```

> [!WAARSCHUWING] Gebruik `iisreset` alleen als laatste redmiddel of binnen een onderhoudsvenster. Het stopt tijdelijk **alle** websites en webapplicaties op de server. Herstart liever alleen de betrokken website (`Restart-WebItem`) of Application Pool (`Restart-WebAppPool`).

## Voorbeelduitvoer

Voorbeelduitvoer van `Get-Website`:

```text output
Name             State   PhysicalPath
----             -----   ------------
Default Web Site Stopped C:\inetpub\wwwroot
Intranet         Started C:\inetpub\intranet
```

## Veelvoorkomende fouten

- **HTTP 503 Service Unavailable:** De Application Pool is gestopt. Vaak komt dit doordat het wachtwoord van het serviceaccount is verlopen of omdat de applicatie herhaaldelijk crasht (*Rapid-Fail Protection*). Controleer de status met `Get-ChildItem IIS:\AppPools` en bekijk de *Application*- en *System*-logboeken in Event Viewer.
- **HTTP 403.14 Forbidden:** Er is geen standaarddocument (zoals `index.html` of `default.aspx`) in de map aanwezig en *Directory Browsing* staat uit.
- **HTTP 401.3 Unauthorized:** De identiteit van de Application Pool (standaard `IIS AppPool\<Naam>`) of `IUSR` heeft geen NTFS-leesrechten op de fysieke map.
- **HTTP 500 Internal Server Error:** Fout in `web.config` (bijv. ongeldige XML of ontbrekende IIS-module zoals URL Rewrite) of een fout in de applicatiecode zelf.
- **Site niet bereikbaar vanaf andere computers:** Controleer of de Windows Firewall inkomend verkeer op TCP-poort 80/443 toestaat en of de DNS-naam (`intranet.contoso.local`) naar het juiste IP-adres wijst.

## Controle achteraf

1. Test de website lokaal en vanaf een client met PowerShell:

```powershell safe
Invoke-WebRequest -Uri 'https://intranet.contoso.local' -UseBasicParsing | Select-Object StatusCode, StatusDescription
```

2. Controleer of de IIS-logbestanden worden aangemaakt in `C:\inetpub\logs\LogFiles\W3SVC<SiteID>\`.
3. Verifieer in een browser dat het TLS-certificaat geldig is en geen beveiligingswaarschuwing geeft.

---
id: docker-basis-run-ps-logs
title: Docker basis: containers starten, bekijken en logboeken lezen
category: applicaties-databases
subcategory: Containers
description: Essentiele Docker CLI-commando's voor dagelijks containerbeheer: images ophalen, containers starten met poortmapping en volumes, status controleren, logs bekijken en veilig opruimen.
kind: command
platform: Linux, Windows (Docker Desktop)
difficulty: beginner
tech: [Docker, Containers, Linux, CLI]
tags: [docker, container, docker run, docker ps, docker logs, docker exec, docker stop, docker rm, docker images, docker pull, docker inspect, port mapping, volume, bind mount, image, registry, docker hub, containerbeheer, exitcode 137]
wp: [B1-K1-W2, B1-K2-W2, B1-K3-W1]
related: [containers-versus-vms, docker-compose-applicatiestack, linux-webserver-apache-nginx, netstat-ss, applicatie-logs-onderhoud-updates]
rights: Lid van de groep docker (Linux) of lokale beheerder / Docker Desktop-gebruiker
status: official
errorcodes: [125, 126, 127, 137]
source: Docker Docs - Docker CLI Reference | https://docs.docker.com/reference/cli/docker/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Met Docker draai je applicaties inclusief hun afhankelijkheden in geisoleerde **containers** op basis van een **image**. Met de basiscommando's `docker run`, `docker ps`, `docker logs` en `docker exec` start, controleer en troubleshoot je losse containers op Linux of Windows.

## Kernbegrippen

| Begrip | Uitleg |
| --- | --- |
| **Image** | Alleen-lezen blauwdruk met de applicatie en benodigde bibliotheken (bijv. `nginx:1.27-alpine`) |
| **Container** | Draaiende (of gestopte) instantie van een image met een eigen schrijfbaar laagje |
| **Port mapping (`-p`)** | Koppelt een poort op de host aan een poort in de container (`-p <hostpoort>:<containerpoort>`) |
| **Volume (`-v`)** | Persistente opslag zodat data bewaard blijft als de container wordt verwijderd of vernieuwd |

## Veelgebruikte commando's

### 1. Images ophalen en bekijken

```bash safe
docker images
```

```bash change
docker pull nginx:alpine
```

### 2. Container starten met `docker run`

Start een nginx-webserver op de achtergrond (`-d`), geef hem een naam (`--name`), koppel hostpoort `8080` aan containerpoort `80` (`-p`) en zorg dat hij automatisch herstart bij een crash of reboot (`--restart unless-stopped`):

```bash change
docker run -d \
  --name web-demo \
  -p 8080:80 \
  --restart unless-stopped \
  -v web-data:/usr/share/nginx/html \
  nginx:alpine
```

Belangrijkste vlaggen van `docker run`:
- `-d` (*detached*): draait op de achtergrond en geeft de terminal direct vrij.
- `--name <naam>`: vaste naam in plaats van een willekeurige naam.
- `-p 8080:80`: verkeer naar hostpoort `8080` gaat naar containerpoort `80`.
- `-e KEY=VALUE`: geeft een omgevingsvariabele mee aan de applicatie.
- `-v <volume>:<pad>`: koppelt een benoemd Docker-volume of een hostmap (*bind mount*, bijv. `/srv/web:/usr/share/nginx/html:ro`).
- `--rm`: verwijdert de container automatisch zodra deze stopt (handig voor tijdelijke testcontainers).

### 3. Draaiende en gestopte containers bekijken (`docker ps`)

Alleen actieve containers tonen:

```bash safe
docker ps
```

Alle containers tonen, inclusief gestopte of gecrashte containers (onmisbaar bij troubleshooting):

```bash safe
docker ps -a
```

### 4. Logboeken bekijken (`docker logs`)

De laatste 100 logregels met tijdstempels bekijken:

```bash safe
docker logs --tail 100 -t web-demo
```

Logs live meelezen (*follow*, stoppen met `Ctrl+C`):

```bash safe
docker logs -f web-demo
```

### 5. In een draaiende container kijken (`docker exec` en `docker inspect`)

Een interactieve shell openen in een draaiende container (gebruik `/bin/sh` bij Alpine-images, `/bin/bash` bij Debian/Ubuntu-images):

```bash change
docker exec -it web-demo /bin/sh
```

IP-adres, mounts, poorten en configuratie opvragen:

```bash safe
docker inspect web-demo
```

### 6. Containers stoppen, herstarten en verwijderen

```bash change
docker stop web-demo
docker start web-demo
docker restart web-demo
```

Een gestopte container verwijderen (benoemde volumes blijven bestaan):

```bash danger
docker rm web-demo
```

Ongebruikte gestopte containers, netwerken en dangling images opruimen:

```bash danger
docker system prune
```

> [!WAARSCHUWING] Voeg nooit gedachteloos `--volumes` toe aan `docker system prune` op een productieserver: daarmee verwijder je alle volumes die op dat moment niet aan een container gekoppeld zijn, wat tot dataverlies kan leiden.

## Voorbeelduitvoer

Voorbeelduitvoer van `docker ps -a`:

```text output
CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS                     PORTS                                   NAMES
a1b2c3d4e5f6   nginx:alpine   "/docker-entrypoint.…"   5 minutes ago   Up 5 minutes               0.0.0.0:8080->80/tcp, :::8080->80/tcp   web-demo
9f8e7d6c5b4a   alpine:3.20    "sh"                     2 hours ago     Exited (0) 2 hours ago                                             test-shell
```

Voorbeelduitvoer van `docker logs --tail 5 web-demo`:

```text output
192.168.10.25 - - [01/Dec/2026:09:42:10 +0000] "GET / HTTP/1.1" 200 615 "-" "curl/8.5.0" "-"
192.168.10.25 - - [01/Dec/2026:09:42:15 +0000] "GET /favicon.ico HTTP/1.1" 404 555 "-" "Mozilla/5.0" "-"
```

## Veelvoorkomende fouten en exitcodes

- **`permission denied while trying to connect to the Docker daemon socket`:** Je gebruiker zit niet in de groep `docker` (op Linux). Voeg de gebruiker toe met `sudo usermod -aG docker $USER` en meld opnieuw aan, of gebruik `sudo`.
- **`Bind for 0.0.0.0:8080 failed: port is already allocated`:** Een ander proces of een andere container gebruikt poort `8080` al. Controleer met `ss -tulpn` of `docker ps` en kies een vrije hostpoort.
- **Container blijft in `Restarting` of `Exited` staan:** Controleer altijd eerst `docker logs <naam>` en kijk naar de exitcode in `docker ps -a`:
  - `125`: fout in het `docker run`-commando zelf (bijv. ongeldige vlag).
  - `126` / `127`: het startcommando in de container is niet uitvoerbaar of niet gevonden.
  - `137`: container is abrupt gestopt (`SIGKILL`), vaak door geheugentekort (**OOMKilled**). Controleer `docker inspect --format '{{.State.OOMKilled}}' <naam>`.
- **Data kwijt na heraanmaken van container:** De data stond in het containerbestandssysteem in plaats van in een volume (`-v`).

## Controle achteraf

1. Controleer met `docker ps` dat de status `Up` is (en niet `Restarting`).
2. Test de bereikbaarheid op de gekoppelde poort, bijvoorbeeld met `curl -I http://localhost:8080`.
3. Controleer `docker logs web-demo` op foutmeldingen tijdens het opstarten.

---
id: docker-compose-applicatiestack
title: Applicatiestack opzetten met Docker Compose (compose.yaml)
category: applicaties-databases
subcategory: Containers
description: Een multi-container applicatie (zoals webapplicatie en database) declaratief definieren in compose.yaml met netwerken, volumes en .env-bestanden, en beheren met docker compose.
kind: procedure
platform: Linux, Windows (Docker Desktop)
difficulty: gemiddeld
tech: [Docker, Docker Compose, YAML, Containers]
tags: [docker compose, docker-compose, compose.yaml, docker-compose.yml, stack, services, volumes, networks, env, omgevingsvariabelen, environment, depends_on, restart policy, docker compose up, docker compose down, docker compose logs, database container, multi-container]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [docker-basis-run-ps-logs, containers-versus-vms, sql-backup-restore, applicatie-logs-onderhoud-updates, applicatie-installatie-advies-checklist]
rights: Lid van de groep docker (Linux) of Docker Desktop-gebruiker
status: official
errorcodes: []
source: Docker Docs - Docker Compose Overview | https://docs.docker.com/compose/ | official | niet live gecontroleerd (2026-12)
source: Docker Docs - Compose file reference | https://docs.docker.com/reference/compose-file/ | official | niet live gecontroleerd (2026-12)
---
## Doel

In de praktijk bestaat een applicatie zelden uit een enkele container, maar uit een **stack** (bijvoorbeeld een webapplicatie, een database en eventueel een reverse proxy). Met **Docker Compose** leg je alle services, netwerken, volumes en omgevingsvariabelen vast in een enkel bestand (`compose.yaml`). Zo is de hele omgeving reproduceerbaar met een commando te starten, bij te werken en te documenteren.

> [!INFO] Moderne Docker-installaties gebruiken de Compose V2-plugin (`docker compose` met een spatie). Het oude losse commando `docker-compose` (met koppelteken) is verouderd.

## Stap 1: Projectmap en `.env`-bestand aanmaken

Bewaar wachtwoorden en klantspecifieke instellingen niet hardgecodeerd in `compose.yaml`, maar in een apart `.env`-bestand in dezelfde map (en sluit `.env` uit van Git via `.gitignore`).

```bash change
mkdir -p /srv/stacks/intranet
cd /srv/stacks/intranet
```

Voorbeeld van `.env` (gebruik in productie sterke, unieke wachtwoorden):

```ini change
APP_PORT=8080
DB_NAME=intranet_db
DB_USER=intranet_user
DB_PASS=VervangDitDoorSterkWachtwoord!
DB_ROOT_PASS=VervangDitDoorRootWachtwoord!
```

## Stap 2: `compose.yaml` opstellen

In onderstaand voorbeeld draaien een webserver (`web`) en een MariaDB-database (`db`) samen in een geisoleerd Docker-netwerk (`backend`). Alleen de webserver publiceert een poort naar de host; de database is uitsluitend intern bereikbaar op servicenaam `db` (ingebouwde Docker-DNS).

```yaml change
services:
  web:
    image: nginx:1.27-alpine
    container_name: intranet-web
    restart: unless-stopped
    ports:
      - "${APP_PORT}:80"
    volumes:
      - ./html:/usr/share/nginx/html:ro
    depends_on:
      db:
        condition: service_healthy
    networks:
      - backend

  db:
    image: mariadb:11.4
    container_name: intranet-db
    restart: unless-stopped
    environment:
      MARIADB_DATABASE: "${DB_NAME}"
      MARIADB_USER: "${DB_USER}"
      MARIADB_PASSWORD: "${DB_PASS}"
      MARIADB_ROOT_PASSWORD: "${DB_ROOT_PASS}"
    volumes:
      - db_data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "healthcheck.sh", "--connect", "--innodb_initialized"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - backend

volumes:
  db_data:

networks:
  backend:
    driver: bridge
```

> [!TIP] Zet geen `ports:` op de databasecontainer tenzij externe beheertools echt rechtstreeks moeten verbinden. Binnen het Docker-netwerk bereiken andere containers de database gewoon via `db:3306`.

## Stap 3: Stack valideren, starten en beheren

Controleer eerst of de YAML-syntaxis klopt en hoe de variabelen uit `.env` worden ingevuld:

```bash safe
docker compose config
```

Start de volledige stack op de achtergrond:

```bash change
docker compose up -d
```

Status van alle services binnen deze stack bekijken:

```bash safe
docker compose ps
```

Logs van alle services of van een specifieke service bekijken:

```bash safe
docker compose logs --tail 50
docker compose logs -f db
```

### Stack bijwerken naar nieuwere images

Haal nieuwe images op en herstart alleen de containers waarvan het image of de configuratie is gewijzigd:

```bash change
docker compose pull
docker compose up -d
```

### Stack stoppen en verwijderen

Containers en netwerken stoppen en verwijderen (benoemde volumes zoals `db_data` blijven behouden):

```bash change
docker compose down
```

Containers, netwerken **en** alle volumes verwijderen (database-inhoud gaat verloren!):

```bash danger
docker compose down -v
```

> [!GEVAAR] `docker compose down -v` verwijdert alle benoemde volumes uit de stack, inclusief de databasebestanden. Gebruik `-v` nooit in productie zonder gecontroleerde back-up.

## Voorbeelduitvoer

Voorbeelduitvoer van `docker compose ps`:

```text output
NAME           IMAGE               COMMAND                  SERVICE   CREATED         STATUS                   PORTS
intranet-db    mariadb:11.4        "docker-entrypoint.s…"   db        2 minutes ago   Up 2 minutes (healthy)   3306/tcp
intranet-web   nginx:1.27-alpine   "/docker-entrypoint.…"   web       2 minutes ago   Up 2 minutes             0.0.0.0:8080->80/tcp
```

## Veelvoorkomende fouten

- **YAML-inspringfouten (`yaml: line X: found character that cannot start any token`):** YAML staat geen tabs toe; gebruik altijd spaties (meestal 2 spaties per niveau). Test wijzigingen met `docker compose config`.
- **Applicatie faalt omdat database nog opstart:** Een simpele `depends_on: [db]` wacht alleen tot de container is *gestart*, niet tot de database klaar is voor verbindingen. Voeg een `healthcheck` toe met `condition: service_healthy`.
- **Verkeerde hostname voor de database:** Gebruik in de applicatieconfiguratie niet `localhost` of `127.0.0.1` (dat verwijst naar de applicatiecontainer zelf), maar de **servicenaam** uit `compose.yaml` (in dit voorbeeld `db`).
- **Bestandsrechten op `.env`:** Beperk de leesrechten van `.env` op Linux met `chmod 600 .env` zodat andere lokale gebruikers de wachtwoorden niet kunnen lezen.

## Controle achteraf

1. Controleer met `docker compose ps` of elke service op `Up` (en indien ingesteld `healthy`) staat.
2. Controleer met `docker compose logs --tail 30` of er geen verbindings- of authenticatiefouten optreden.
3. Test een herstart (`docker compose restart`) en controleer of de databasegegevens in het volume `db_data` behouden blijven.

---
id: applicatie-installatie-advies-checklist
title: Checklist voor applicatie-installatie en installatieadvies
category: applicaties-databases
subcategory: Applicatiebeheer
description: Gestructureerde checklist en adviessjabloon voor het voorbereiden, beoordelen, testen en gecontroleerd installeren van nieuwe bedrijfsapplicaties op servers of werkstations.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Applicatiebeheer, Windows, Linux, Documentatie]
tags: [applicatie installeren, installatiechecklist, installatieadvies, systeemvereisten, prerequisites, afhankelijkheden, dependencies, poorten, firewall, serviceaccount, back-up, rollback, testomgeving, acceptatietest, beheeroverdracht, software uitrol, pre-installatie]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [msiexec-silent-install-software-uitrol, requirements-verzamelen, implementatie-testplan-sjabloon, wijzigingsbeheer-rfc-sjabloon, beheerhandleiding-overdracht-checklist, licentiebeheer-software-inventaris]
rights: Geen speciale rechten voor het opstellen; beheerrechten voor de uitvoering
status: practice
errorcodes: []
source: NCSC - Basisprincipes veilig systeem- en applicatiebeheer | https://www.ncsc.nl/ | general | niet live gecontroleerd (2026-12)
---
## Doel

Voordat je een nieuwe applicatie of grote update op een productieserver of werkstations installeert, breng je eerst de eisen, risico's en afhankelijkheden in kaart. Met deze checklist voorkom je poortconflicten, ontbrekende licenties, dataverlies of onbeheerbare maatwerkinstallaties, en kun je een onderbouwd **installatieadvies** geven aan de opdrachtgever of change-board.

## Overzicht van de vijf fasen

| Fase | Doel | Resultaat |
| --- | --- | --- |
| 1. Intake en advies | Functionele en technische eisen toetsen aan de omgeving | Goedgekeurd installatieadvies / RFC |
| 2. Voorbereiding | Prerequisites, rechten, netwerk en back-up regelen | Schone uitgangssituatie met terugvaloptie |
| 3. Testinstallatie | Installeren en testen in lab- of acceptatieomgeving | Vastgelegde parameters en testrapport |
| 4. Productie-uitrol | Gecontroleerd installeren binnen onderhoudsvenster | Werkende applicatie in productie |
| 5. Nazorg en overdracht | Monitoring, logging, licenties en documentatie afronden | Overgedragen aan beheer en servicedesk |

## Fase 1: Beoordeling en installatieadvies

Beantwoord deze vragen voordat je akkoord geeft op de installatie:

- **Doel en eigenaar:** Wie is de functioneel beheerder (aanspreekpunt bij vragen) en wie is de technisch beheerder?
- **Ondersteunde platformen:** Is de applicatie officieel ondersteund op het besturingssysteem (bijv. Windows Server 2022, Ubuntu 24.04 LTS)?
- **Architectuur:** Draait de applicatie lokaal op werkstations, op een centrale applicatieserver, in een container of als SaaS? Heeft de applicatie een eigen database nodig?
- **Licenties en kosten:** Welk licentiemodel geldt (per gebruiker, per apparaat, per core) en zijn de licenties aangeschaft?
- **Beveiliging en privacy:** Verwerkt de applicatie persoonsgegevens (AVG)? Ondersteunt de applicatie SSO/MFA en versleuteling (HTTPS/TLS)?
- **Levenscyclus en updates:** Hoe worden beveiligingsupdates geleverd (automatisch, MSI, apt, nieuwe container-image) en tot wanneer wordt deze versie ondersteund (*End of Life*)?

### Sjabloon kort installatieadvies

```text output
INSTALLATIEADVIES - [Naam applicatie en versie]
Datum:           2026-12-01
Aanvrager:       [Afdeling / naam]
Advies:          [Akkoord / Akkoord onder voorwaarden / Afgewezen]

1. Samenvatting
   [Korte beschrijving van de applicatie en waarvoor deze wordt ingezet.]

2. Technische randvoorwaarden
   - Server / client:  [Bijv. nieuwe VM SRV-APP04, 4 vCPU, 8 GB RAM, 80 GB schijf]
   - Afhankelijkheden: [Bijv. .NET 8 Runtime, SQL Server 2022 database]
   - Netwerk / poorten:[Bijv. TCP 443 inkomend vanaf VLAN 20, TCP 1433 naar SRV-SQL01]
   - Authenticatie:    [Bijv. Entra ID SSO of eigen serviceaccount svc_appx]

3. Risico's en maatregelen
   - [Risico 1, bijv. herstart vereist] -> [Maatregel: uitrol in onderhoudsvenster]
   - [Risico 2, bijv. eigen database]   -> [Maatregel: opnemen in dagelijkse back-up]

4. Benodigde vervolgstappen
   [Bijv. RFC indienen, testinstallatie op ACC-APP04, gebruikersacceptatietest.]
```

## Fase 2: Pre-installatie checklist

Loop deze punten af voordat je de installer start:

1. **Systeembronnen:** Controleer CPU, RAM en vrije schijfruimte (reken ook op groei van databases en logbestanden).
2. **Prerequisites:** Installeer vooraf vereiste runtimes (zoals Visual C++ Redistributable, .NET, Java, IIS of Python) in de exact vereiste versie.
3. **Accounts en rechten:** Gebruik voor services een apart **serviceaccount** met *least privilege* (geen Domain Admin) en sla het wachtwoord op in de wachtwoordkluis.
4. **Netwerk en certificaten:** Regel DNS-records, firewallregels (lokaal en netwerkfirewall) en geldige TLS-certificaten.
5. **Installatiebron controleren:** Download software uitsluitend vanaf de officiele leverancier en controleer waar mogelijk de SHA256-hash of digitale handtekening.
6. **Back-up en rollbackplan:** Maak een snapshot/checkpoint (kortdurend) en een reguliere back-up van server en database. Leg vooraf vast hoe je teruggaat als de installatie mislukt.

> [!WAARSCHUWING] Een VM-snapshot is een handige snelle terugvaloptie tijdens een installatie, maar vervangt geen reguliere back-up en mag nooit dagen of weken blijven staan. Verwijder de snapshot zodra de uitrol is geslaagd en geaccepteerd.

## Fase 3 en 4: Testen en uitvoeren

1. **Test eerst buiten productie:** Voer de installatie uit op een test-VM of proefwerkstation en noteer alle gekozen opties, paden en stille installatieparameters.
2. **Controleer integraties:** Test koppelingen met Active Directory/LDAP, SMTP-mailserver, databases, netwerkshares en printers.
3. **Gebruikersacceptatietest (UAT):** Laat een echte eindgebruiker (niet alleen de beheerder met adminrechten) de belangrijkste functies testen.
4. **Productie-uitrol:** Voer de installatie uit volgens de geteste procedure, bij voorkeur binnen een afgesproken onderhoudsvenster en met logging ingeschakeld.

## Fase 5: Nazorg en overdracht

- [ ] Applicatie en eventuele database opgenomen in de **back-up** (en herstel getest).
- [ ] Service, poort en schijfruimte toegevoegd aan **monitoring en alerting**.
- [ ] **Logrotatie** en retentie ingesteld zodat logbestanden de schijf niet vullen.
- [ ] **Licentiegegevens**, versienummer en eigenaar geregistreerd in de CMDB / software-inventaris.
- [ ] **Beheerhandleiding** en bekende fouten gedeeld met de servicedesk.

## Veelvoorkomende fouten

- **Installeren als administrator en alleen als administrator testen:** Gewone gebruikers lopen daarna vast op ontbrekende schrijfrechten in `C:\Program Files` of het register.
- **Geen rollbackplan vooraf:** Als een upgrade halverwege een databaseschema wijzigt en faalt, kost herstel zonder voorafgaande databaseback-up uren downtime.
- **Vergeten van monitoring en back-up:** De applicatie werkt op dag 1, maar bij een storing maanden later blijkt de database nooit te zijn geback-upt.

## Controle achteraf

1. Alle onderdelen van de fase-5-checklist zijn afgevinkt en gedocumenteerd.
2. De functioneel beheerder heeft schriftelijk akkoord gegeven op de werking in productie.
3. Tijdelijke installatiebestanden en VM-snapshots zijn opgeruimd.

---
id: applicatie-logs-onderhoud-updates
title: Applicatielogs beheren, onderhoud uitvoeren en updates plannen
category: applicaties-databases
subcategory: Onderhoud en monitoring
description: Applicatielogs vinden en roteren op Windows en Linux, periodiek onderhoud uitvoeren zonder onverwachte downtime, en applicatie-updates veilig plannen en testen.
kind: procedure
platform: Windows, Linux
difficulty: gemiddeld
tech: [Applicatiebeheer, PowerShell, Bash, Logging, Logrotate]
tags: [applicatielogs, logging, logrotatie, logrotate, schijfruimte, onderhoud, maintenance window, onderhoudsvenster, applicatie updates, patchen, versiebeheer, changelog, rollback, event viewer, journalctl, health check, logretentie, monitoring]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1, B1-K3-W2]
related: [logs-verzamelen-interpreteren, event-viewer-get-winevent-wevtutil, linux-systemctl-journalctl, patchmanagement-procedure, docker-basis-run-ps-logs, backup-herstelprocedure]
rights: Administratorrechten (Windows) of root/sudo (Linux) voor logrotatie en updates
status: practice
errorcodes: []
source: Microsoft Learn - Event Logging (Windows) | https://learn.microsoft.com/en-us/windows/win32/eventlog/event-logging | official | niet live gecontroleerd (2026-12)
source: Ubuntu Manpages - logrotate | https://manpages.ubuntu.com/ | general | niet live gecontroleerd (2026-12)
---
## Doel

Een applicatie installeren is pas het begin. In de beheerfase zorg je dat applicaties stabiel, veilig en bereikbaar blijven door **logs te beheren** (zodat storingen verklaarbaar blijven en schijven niet vollopen), **periodiek onderhoud** uit te voeren en **updates gecontroleerd door te voeren**.

## Waar vind je applicatielogs?

| Platform / type | Standaard locaties | Hulpmiddelen |
| --- | --- | --- |
| **Windows-applicaties** | Event Viewer (*Application*, *Applications and Services Logs*), `C:\ProgramData\<App>\Logs` | `Get-WinEvent`, `Select-String` |
| **IIS (Windows)** | `C:\inetpub\logs\LogFiles\W3SVC*\` | PowerShell, teksteditor |
| **Linux-diensten** | `systemd`-journal en `/var/log/<app>/` | `journalctl`, `grep`, `tail` |
| **Docker-containers** | Docker logging driver (standaard `json-file`) | `docker logs`, `docker compose logs` |

## Stap 1: Logs inspecteren en grote logmappen opsporen

### Op Windows (PowerShell)

Recente fouten (Level 1 = Critical, 2 = Error) van de afgelopen 24 uur uit het Application-logboek halen:

```powershell safe
$sinds = (Get-Date).AddHours(-24)
Get-WinEvent -FilterHashtable @{ LogName = 'Application'; Level = 1, 2; StartTime = $sinds } -ErrorAction SilentlyContinue |
    Select-Object -First 20 TimeCreated, ProviderName, Id, Message
```

Grote logbestanden (ouder dan 30 dagen) opsporen in een applicatielogmap (alleen bekijken):

```powershell safe
Get-ChildItem -Path 'C:\inetpub\logs\LogFiles' -Recurse -File -Filter '*.log' |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } |
    Select-Object FullName, LastWriteTime, @{ Name = 'MB'; Expression = { [math]::Round($_.Length / 1MB, 2) } }
```

Oude logbestanden gecontroleerd opruimen (test eerst altijd met `-WhatIf`!):

```powershell change admin
Get-ChildItem -Path 'C:\inetpub\logs\LogFiles' -Recurse -File -Filter '*.log' |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } |
    Remove-Item -WhatIf
```

### Op Linux (Bash en `logrotate`)

Grootste logmappen onder `/var/log` vinden:

```bash safe
sudo du -sh /var/log/* | sort -hr | head -n 15
```

Foutmeldingen van een specifieke systemd-service sinds vandaag bekijken:

```bash safe
journalctl -u mijn-applicatie.service --since today -p err
```

Automatische **logrotatie** instellen in `/etc/logrotate.d/mijn-applicatie` zodat logs dagelijks roteren, gecomprimeerd worden en maximaal 14 dagen bewaard blijven:

```ini change admin
/var/log/mijn-applicatie/*.log {
    daily
    rotate 14
    compress
    delaycompress
    missingok
    notifempty
    copytruncate
}
```

Test de logrotate-configuratie eerst in debugmodus zonder bestanden echt te wijzigen:

```bash safe admin
sudo logrotate -d /etc/logrotate.d/mijn-applicatie
```

> [!LET OP] De optie `copytruncate` is handig voor applicaties die hun logbestand niet opnieuw openen na hernoemen, maar kan bij zeer intensieve logging heel soms een paar regels tussen kopieren en legen verliezen. Gebruik waar mogelijk een `postrotate`-signaal als de applicatie dat ondersteunt.

## Stap 2: Onderhoudsroutine voor applicaties

Plan periodiek (wekelijks of maandelijks) een vaste controle:

1. **Schijfruimte en loggroei:** Controleer vrije ruimte op zowel OS-schijf als datapartities (waarschuwingsdrempel vaak bij 80% vol).
2. **Services en processen:** Controleer of alle bijbehorende services draaien en of er geen geheugenlek (*memory leak*) zichtbaar is.
3. **Certificaten en secrets:** Controleer de verloopdatum van TLS-certificaten, API-sleutels en serviceaccount-wachtwoorden (minstens 30 dagen vooruit).
4. **Back-up en retentie:** Controleer of de laatste applicatie- en databaseback-up is geslaagd en voer periodiek een hersteltest uit.
5. **Tijdelijke bestanden en cache:** Ruim verouderde temp-bestanden, oude installers en ongebruikte Docker-images op.

## Stap 3: Applicatie-updates veilig doorvoeren

Volg bij elke functionele of beveiligingsupdate een vast stappenplan:

1. **Release notes lezen:** Controleer de *changelog* op *breaking changes*, gewijzigde systeemvereisten (bijv. hogere .NET- of PHP-versie) en automatische databasemigraties.
2. **Classificeren en plannen:**
   - *Kritieke beveiligingspatch:* versneld testen en zo snel mogelijk uitrollen.
   - *Minor update / bugfix:* opnemen in het reguliere onderhoudsvenster.
   - *Major upgrade:* behandelen als volwaardige wijziging (RFC) met volledige acceptatietest.
3. **Communiceren:** Informeer gebruikers vooraf over het onderhoudsvenster en verwachte downtime.
4. **Back-up maken:** Maak direct voor de update een volledige back-up van configuratiebestanden en database.
5. **Uitvoeren en valideren:** Voer de update uit, herstart de dienst indien nodig en controleer direct de logs en kernfuncties (*smoke test*).
6. **Documenteren:** Noteer de nieuwe versie, datum, uitvoerder en eventuele bijzonderheden in het wijzigingslogboek.

## Voorbeelduitvoer

Voorbeelduitvoer van `sudo du -sh /var/log/* | sort -hr | head -n 5`:

```text output
1.4G    /var/log/journal
380M    /var/log/nginx
92M     /var/log/mijn-applicatie
18M     /var/log/syslog
4.2M    /var/log/auth.log
```

## Veelvoorkomende fouten

- **Schijf loopt vol door debug-logging:** Tijdens een eerdere storing is het logniveau op `DEBUG` of `TRACE` gezet en niet teruggezet naar `INFO` of `WARNING`. Controleer altijd het logniveau na troubleshooting.
- **Logs verwijderen terwijl een proces ze openhoudt (Linux):** Met `rm` verdwijnt de bestandsnaam, maar de schijfruimte komt pas vrij als de applicatie wordt herstart of als je het bestand leegt met `truncate -s 0 /pad/naar/app.log`.
- **Updaten zonder versie vast te leggen (`latest`-tag bij Docker):** Als een update mislukt, weet je zonder vastgelegd versienummer niet exact naar welke versie je moet terugrollen. Pin versies altijd expliciet.
- **Compliance-retentie vergeten:** Verwijder security- of auditlogs niet te vroeg; stem bewaartermijnen af met de organisatie of security officer.

## Controle achteraf

1. Controleer dat het logniveau op `INFO` of `WARNING` staat (geen vergeten `DEBUG`).
2. Controleer dat de applicatieservice actief is, foutvrij logt en normaal reageert op een functionele test.
3. Controleer dat het nieuwe versienummer is bijgewerkt in de inventaris en dat eventuele tijdelijke snapshots zijn verwijderd.

---
id: licentiebeheer-software-inventaris
title: Licentiebeheer en software-inventarisatie (SAM)
category: applicaties-databases
subcategory: Applicatiebeheer
description: Licentiemodellen begrijpen, software-compliance bewaken en geinstalleerde software op Windows en Linux inventariseren als basis voor Software Asset Management (SAM).
kind: concept
platform: Windows, Linux
difficulty: beginner
tech: [SAM, PowerShell, Linux, Licenties]
tags: [licentiebeheer, software asset management, sam, licentiemodellen, per gebruiker, per apparaat, per core, cal, volume licensing, open source, gpl, mit, compliance, software-inventaris, software inventariseren, winget, dpkg, rpm, register, uninstall key, audit, schaduw-it, shadow it]
wp: [B1-K1-W1, B1-K2-W1, P2-K1-W1]
related: [winget-softwarebeheer, msiexec-silent-install-software-uitrol, serverinventarisatie-sjabloon, rds-rollen-licenties-concept, m365-licenties-toewijzen, applicatie-installatie-advies-checklist]
rights: Gewone gebruikersrechten voor basisinventarisatie; beheerrechten voor centrale uitlezing
status: general
errorcodes: []
source: Microsoft Learn - Licensing | https://learn.microsoft.com/en-us/licensing/ | unverified | niet live gecontroleerd (2026-12)
source: Open Source Initiative - Licenses | https://opensource.org/licenses | official | niet live gecontroleerd (2026-12)
---
## Doel

**Software Asset Management (SAM)** is het bijhouden, beheren en optimaliseren van alle software en licenties binnen een organisatie. Goed licentiebeheer voorkomt juridische en financiele risico's bij een **software-audit** (onderlicentiering), bespaart kosten door ongebruikte licenties in te trekken (overlicentiering) en helpt ongewenste of verouderde software (*Shadow IT*) op te sporen.

## Veelvoorkomende licentiemodellen

| Licentiemodel | Hoe wordt geteld? | Voorbeeld / aandachtspunt |
| --- | --- | --- |
| **Per gebruiker (Named User)** | Per unieke persoon, vaak op meerdere apparaten | Microsoft 365; intrekken zodra een medewerker uit dienst gaat |
| **Per apparaat (Per Device)** | Per fysieke of virtuele computer | Werkstationsoftware of OEM-licenties; gebonden aan het apparaat |
| **Concurrent / Floating** | Maximaal aantal gelijktijdige gebruikers via een licentieserver | CAD- of ontwerpsoftware; voordelig bij wisselend gebruik |
| **Per core / processor** | Aantal fysieke of virtuele CPU-cores op de server | Windows Server, SQL Server; let op minimumaantal cores per host/VM |
| **Server + CAL** | Serverlicentie plus *Client Access License* per gebruiker of apparaat | Windows Server (User CAL vs. Device CAL), RDS CAL's |
| **Abonnement (SaaS / Subscription)** | Periodieke betaling (maand/jaar) inclusief updates | Cloudapplicaties, antivirus, back-updiensten |
| **Perpetual (Eeuwigdurend)** | Eenmalige aanschaf, optioneel onderhoudscontract voor upgrades | Oudere on-premises software; versiebeperkt zonder onderhoud |
| **Open Source (bijv. MIT, Apache, GPL)** | Gratis te gebruiken, maar gebonden aan licentievoorwaarden | Controleer voorwaarden bij aanpassen of herdistribueren (bijv. GPL-copyleft) |

> [!VERIFIEER] Exacte licentieregels (zoals minimum cores per server, virtualisatierechten bij Windows Server Standard versus Datacenter en CAL-eisen) wijzigen regelmatig. Raadpleeg altijd de actuele Product Terms van de leverancier voordat je licenties inkoopt of een audit beantwoordt.

## Wat leg je vast in een software-inventaris?

Een bruikbare software-inventaris (in een CMDB, SAM-tool of gestructureerd overzicht) bevat per applicatie minimaal:

- **Applicatienaam, leverancier en versie** (inclusief ondersteuningsstatus / *End of Life*).
- **Aantal geinstalleerde exemplaren of actieve gebruikers** (werkelijk gebruik).
- **Aantal aangeschafte licenties** en het bijbehorende **licentiemodel**.
- **Bewijs van aankoop** (factuur, contractnummer, licentiesleutel of portalaccount).
- **Verloop- en verlengingsdatum** (opzegtermijn op tijd signaleren).
- **Eigenaar** (welke afdeling of budgethouder verantwoordelijk is).

## Software inventariseren via de command-line

In grotere omgevingen gebeurt inventarisatie centraal via Intune, SCCM/MECM, Lansweeper of een RMM-agent. Voor een snelle controle of een enkel systeem gebruik je onderstaande commando's.

### Windows: geinstalleerde software exporteren naar CSV (PowerShell)

Lees zowel de 64-bits als 32-bits `Uninstall`-sleutels uit het register (gebruik **niet** `Win32_Product`, omdat die WMI-klasse een herconfiguratie van MSI-pakketten kan triggeren).

```powershell safe
$paden = @(
    'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'
)

Get-ItemProperty -Path $paden -ErrorAction SilentlyContinue |
    Where-Object { $_.DisplayName } |
    Select-Object DisplayName, DisplayVersion, Publisher, InstallDate |
    Sort-Object DisplayName |
    Export-Csv -Path 'C:\Temp\software-inventaris.csv' -NoTypeInformation -Encoding UTF8
```

> [!WAARSCHUWING] Vermijd `Get-CimInstance Win32_Product` voor software-inventarisatie op Windows. Het opvragen van `Win32_Product` start op de achtergrond een consistentiecontrole (repair) voor elk MSI-pakket op het systeem, wat traag is en onverwachte wijzigingen kan veroorzaken.

Snel overzicht via `winget` (toont ook Store- en gebruikersinstallaties):

```powershell safe
winget list
```

### Linux: geinstalleerde pakketten inventariseren

Op Debian/Ubuntu-systemen (`dpkg`):

```bash safe
dpkg-query -W -f='${Package}\t${Version}\n' | sort > /tmp/software-inventaris.tsv
```

Op RHEL/Rocky/AlmaLinux-systemen (`rpm`):

```bash safe
rpm -qa --qf '%{NAME}\t%{VERSION}-%{RELEASE}\n' | sort > /tmp/software-inventaris.tsv
```

## Voorbeelduitvoer

Voorbeelduitvoer van de PowerShell-inventarisatie (zonder `Export-Csv`, weergegeven in tabelvorm):

```text output
DisplayName                  DisplayVersion Publisher              InstallDate
-----------                  -------------- ---------              -----------
7-Zip 24.08 (x64)            24.08.00.0     Igor Pavlov            20261114
Git                          2.47.1         The Git Development... 20261003
Microsoft Edge               131.0.2903.51  Microsoft Corporation  20261128
Notepad++ (64-bit x64)       8.7.1          Notepad++ Team         20260919
```

## Compliance-controle: aangeschaft versus gebruikt

Vergelijk periodiek het **werkelijk gebruik** met het **aantal gekochte licenties**:

- **Werkelijk > Gekocht (onderlicentiering):** Compliance-risico. Koop licenties bij of verwijder ongebruikte/ongeautoriseerde installaties.
- **Werkelijk < Gekocht (overlicentiering):** Onnodige kosten. Verlaag het aantal abonnementen bij de eerstvolgende verlenging (*license harvesting*).
- **Onbekende software (Shadow IT):** Beoordeel of de software veilig en toegestaan is. Blokkeer ongewenste installaties door gebruikers geen lokale administratorrechten te geven en applicatiebeheer centraal te regelen.

## Veelvoorkomende fouten

- **Licenties niet intrekken bij uitdiensttreding:** Maandelijkse SaaS- en M365-licenties lopen stilzwijgend door als ze niet in de offboarding-checklist staan.
- **Alleen HKLM uitlezen op Windows:** Sommige applicaties installeren zichzelf in het gebruikersprofiel (`HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*`) zonder adminrechten en verschijnen daardoor niet in een standaard HKLM-export.
- **Gratis voor thuisgebruik verwarren met gratis voor bedrijven:** Veel freeware-tools zijn uitsluitend gratis voor privegebruik en vereisen een betaalde zakelijke licentie in een bedrijfsomgeving.
- **Ontbrekende test- en ontwikkelomgevingen:** Vergeet niet te controleren of test-, acceptatie- en uitwijkservers aparte licenties vereisen volgens de leveranciersvoorwaarden.

## Controle achteraf

1. Controleer of de inventarisatie zowel servers als werkstations (en SaaS-portalen) omvat.
2. Controleer of voor elke commerciele applicatie een eigenaar, aankoopbewijs en verloopdatum bekend zijn.
3. Plan een kwartaal- of halfjaarlijkse hercontrole in, gekoppeld aan het in- en uitdiensttredingsproces.
