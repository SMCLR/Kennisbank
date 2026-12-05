---
id: wsus-installeren-configureren
title: WSUS installeren en configureren
category: windows-server
subcategory: Updatebeheer
description: Windows Server Update Services (WSUS) installeren met de Windows Internal Database, de postinstall uitvoeren, producten kiezen en synchroniseren, en de server onderhouden met een cleanup.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [WSUS, PowerShell, Windows Server]
tags: [wsus, windows server update services, updates, patchen, patchmanagement, update server, wsusutil, postinstall, synchronisatie, sync, producten, classificaties, wid, windows internal database, wsus cleanup, Invoke-WsusServerCleanup, updates goedkeuren, patch server]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W2]
related: [wsus-groepen-goedkeuringen-gpo, windows-update-hotfix-wusa, patchmanagement-procedure, windows-server-rollen-installeren]
rights: Lid van de lokale groep Administrators op de WSUS-server
status: general
source: Microsoft Learn - Windows Server Update Services (WSUS) | https://learn.microsoft.com/en-us/windows-server/administration/windows-server-update-services/get-started/windows-server-update-services-wsus | unverified | niet live gecontroleerd
---
## Doel

WSUS is een updateserver in je eigen netwerk. Je downloadt de updates een keer van Microsoft Update en laat clients en servers ze van jouw server halen. Zo bepaal je zelf welke updates wanneer worden uitgerold en bespaar je internetverkeer.

## Wanneer gebruik je dit?

- Je beheert meer dan een paar computers en wilt updates eerst testen voor je ze breed uitrolt.
- Clients mogen niet allemaal rechtstreeks naar internet voor updates.
- Je wilt rapportage over welke computer welke update mist.

> [!VERIFIEER] Microsoft heeft aangekondigd dat WSUS niet meer wordt uitgebreid met nieuwe functies, maar nog wel wordt ondersteund. Controleer de actuele levenscyclus en alternatieven (zoals Intune of Azure Update Manager) op Microsoft Learn voor je een nieuwe omgeving ontwerpt.

## Voorbereiding

- Een server met voldoende schijfruimte op een aparte volume voor de updatebestanden. Hoeveel je nodig hebt hangt af van de gekozen producten en talen.
- Internettoegang voor de server naar Microsoft Update (of een upstream WSUS-server).
- Kies vooraf: Windows Internal Database (WID, simpel) of SQL Server (voor grotere omgevingen).

## Commando's

Rol installeren met de WID-database en de beheerconsole.

```powershell change admin
Install-WindowsFeature -Name UpdateServices -IncludeManagementTools
```

Postinstall uitvoeren: maakt de database en de WsusContent-map aan. Pas het pad aan.

```powershell change admin
New-Item -Path 'D:\WSUS' -ItemType Directory -Force
& 'C:\Program Files\Update Services\Tools\wsusutil.exe' postinstall CONTENT_DIR=D:\WSUS
```

Status en configuratie bekijken met de WSUS-module.

```powershell safe
Get-WsusServer | Select-Object Name, PortNumber, UseSecureConnection
(Get-WsusServer).GetSubscription().GetLastSynchronizationInfo()
```

Een synchronisatie starten.

```powershell change
$sub = (Get-WsusServer).GetSubscription()
$sub.StartSynchronization()
```

Onderhoud: opruimen van vervangen en verlopen updates.

```powershell change admin
Invoke-WsusServerCleanup -CleanupObsoleteUpdates -CleanupUnneededContentFiles -DeclineSupersededUpdates -DeclineExpiredUpdates
```

## Configuratie in de console

1. Open **Windows Server Update Services** en doorloop de wizard: upstream server, proxy, talen, producten, classificaties en het synchronisatieschema.
2. Kies bij producten alleen wat je echt beheert (bijvoorbeeld Windows 10/11 en Windows Server 2022). Elk extra product vergroot database en schijfgebruik.
3. Start de eerste synchronisatie en wacht tot hij klaar is. Dit duurt lang.
4. Kies een automatische synchronisatie, bijvoorbeeld een keer per dag.

## Verwachte uitvoer

Voorbeelduitvoer van `Get-WsusServer`; waarden verschillen per installatie.

```text output
Name        PortNumber UseSecureConnection
----        ---------- -------------------
SRV-WSUS01        8530               False
```

## Veelvoorkomende fouten

- **Console meldt dat de verbinding mislukt na installatie.** De postinstall is niet uitgevoerd of de service WsusService draait niet. Controleer `Get-Service WsusService, W3SVC`.
- **Schijf loopt vol.** Het content-volume was te klein of er worden te veel producten en talen gesynchroniseerd. Beperk de selectie en voer de cleanup uit.
- **Synchronisatie mislukt.** Controleer proxy- en firewallinstellingen van de server richting Microsoft Update.
- **Poorten.** Standaard luistert WSUS op 8530 (HTTP) en 8531 (HTTPS). De firewall moet dit toestaan voor de clients.

## Controle achteraf

1. De console toont een geslaagde synchronisatie en updates in de lijst.
2. `Get-Service WsusService` is `Running`.
3. Een testclient meldt zich na het toepassen van de GPO (zie het artikel over groepen en goedkeuringen).

## Waarschuwingen

> [!WAARSCHUWING] Zet WSUS niet op een domeincontroller. Gebruik een aparte server en plan back-ups van de database en content-map.

> [!LET OP] Voer regelmatig de cleanup uit. Zonder onderhoud wordt de console traag en groeit de database.

***

---
id: wsus-groepen-goedkeuringen-gpo
title: WSUS-computergroepen, goedkeuringen en GPO-koppeling
category: windows-server
subcategory: Updatebeheer
description: Computergroepen voor test en productie maken in WSUS, updates goedkeuren, clients via een GPO naar de WSUS-server laten wijzen met client-side targeting en de werking controleren.
kind: procedure
platform: Windows Server 2019/2022, Windows 10/11
difficulty: gemiddeld
tech: [WSUS, Group Policy, PowerShell]
tags: [wsus, computergroepen, computer groups, client-side targeting, goedkeuren, approve, Approve-WsusUpdate, Get-WsusUpdate, gpo wsus, Specify intranet Microsoft update service location, WUServer, updates uitrollen, testgroep, pilot, ring, automatische goedkeuring, auto approval]
wp: [B1-K2-W2, B1-K3-W2, B1-K1-W3]
related: [wsus-installeren-configureren, windows-update-hotfix-wusa, gpupdate-gpresult, patchmanagement-procedure, gpo-beheer-powershell]
rights: WSUS-beheerder (lid van de groep WSUS Administrators) en rechten om een GPO te maken en te koppelen
status: general
source: Microsoft Learn - WSUS Approve updates | https://learn.microsoft.com/en-us/windows-server/administration/windows-server-update-services/deploy/4-configure-wsus | unverified | niet live gecontroleerd
---
## Doel

Met computergroepen rol je updates gefaseerd uit: eerst naar een kleine testgroep, daarna naar de rest. Een GPO zorgt dat clients de WSUS-server gebruiken en in de juiste groep terechtkomen.

## Opzet

| Groep | Doel |
| --- | --- |
| Test | Een paar eigen computers; krijgen updates als eerste |
| Productie | Alle overige clients; krijgen updates na een succesvolle test |
| Servers | Servers apart, met eigen onderhoudsvenster |

## Stappen

1. Open in de WSUS-console **Computers** en kies **Computer Groups** (onder **All Computers**) om de groepen aan te maken. Kies in **Options > Computers** de optie **Use Group Policy or registry settings on computers** zodat de GPO de groep bepaalt.
2. Maak een GPO en koppel hem aan de OU met clients. De instellingen staan onder **Computer Configuration > Administrative Templates > Windows Components > Windows Update**:
   - **Specify intranet Microsoft update service location**: vul bij beide velden de URL in, bijvoorbeeld `http://srv-wsus01.contoso.local:8530`.
   - **Enable client-side targeting**: vul de exacte groepsnaam in, bijvoorbeeld `Test`.
   - **Configure Automatic Updates**: kies het gedrag (downloaden, installeren, tijdstip).
3. Wacht tot de clients de GPO hebben verwerkt of forceer dat met `gpupdate /force`.
4. Keur updates goed voor de groep: in de console via **Updates**, rechtermuisknop, **Approve**.

## Commando's

Wat een client van de GPO heeft ontvangen controleren.

```powershell safe
Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate' | Select-Object WUServer, WUStatusServer, TargetGroup, TargetGroupEnabled
```

Updates bekijken die nog niet zijn goedgekeurd.

```powershell safe
Get-WsusUpdate -Approval Unapproved -Status FailedOrNeeded | Select-Object -First 10
```

Een update goedkeuren voor de testgroep. Vervang de update-ID of zoek eerst via `Get-WsusUpdate`.

```powershell change
Get-WsusUpdate -Approval Unapproved -Status FailedOrNeeded |
  Where-Object { $_.Update.Title -like '*Cumulative*' } |
  Approve-WsusUpdate -Action Install -TargetGroupName 'Test'
```

Een computer in de console opzoeken.

```powershell safe
Get-WsusComputer -NameIncludes 'PC01' | Select-Object FullDomainName, LastReportedStatusTime, ComputerTargetGroups
```

## Verwachte uitvoer

Voorbeelduitvoer van de registerquery op een client.

```text output
WUServer          : http://srv-wsus01.contoso.local:8530
WUStatusServer    : http://srv-wsus01.contoso.local:8530
TargetGroup       : Test
TargetGroupEnabled: 1
```

## Veelvoorkomende fouten

- **Client verschijnt niet in de console.** De GPO is niet toegepast (controleer met `gpresult /r`), de WSUS-poort is geblokkeerd of de client heeft nog geen scan gedaan. Geef het even tijd.
- **Client staat in "Unassigned Computers".** De groepsnaam in de GPO klopt niet exact, of de console staat niet op het gebruik van de GPO voor targeting.
- **Update wordt niet aangeboden.** De update is niet goedgekeurd voor de groep waar de client in zit, of de client heeft hem niet nodig.
- **Kloppende GPO maar de client gaat toch naar Microsoft.** Een lokale of tweede GPO overschrijft de instelling. Bekijk de resultante policy.

## Controle achteraf

1. In de console staat de client in de juiste groep en rapporteert recent.
2. Op de client toont Windows Update de goedgekeurde updates.
3. Na de test op de testgroep keur je dezelfde update goed voor Productie en volg je de rapportage.

## Waarschuwingen

> [!WAARSCHUWING] Keur nooit blind alle updates goed voor alle computers. Test eerst op een kleine groep en houd een terugdraaiplan (updates verwijderen) bij de hand.

> [!INFO] Automatische goedkeuringsregels sparen werk, maar werken voor alle computers die onder de regel vallen. Gebruik ze bewust, bijvoorbeeld alleen voor definitie-updates.

***

---
id: adcs-enterprise-ca-concept-installatie
title: AD CS: enterprise CA en PKI, concept en installatie
category: windows-server
subcategory: Certificaten en PKI
description: Uitleg over een Microsoft PKI met Active Directory Certificate Services, het verschil tussen root- en issuing CA, en de basisstappen om een enterprise CA te installeren en te controleren.
kind: concept
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [AD CS, PKI, PowerShell, certutil]
tags: [ad cs, adcs, active directory certificate services, pki, ca, certificate authority, enterprise ca, standalone ca, root ca, issuing ca, subordinate ca, crl, cdp, aia, certutil, Install-AdcsCertificationAuthority, certificaten, certificaat uitgeven, public key infrastructure]
wp: [B1-K2-W1, P2-K1-W1, P2-K2-W1]
related: [adcs-certificaatsjablonen-autoenrollment, tls-certificaten-openssl, ad-ds-forest-installeren, windows-server-rollen-installeren]
rights: Enterprise Admins (voor een enterprise CA) en lokale beheerder op de CA-server
status: general
source: Microsoft Learn - Active Directory Certificate Services overview | https://learn.microsoft.com/en-us/windows-server/identity/ad-cs/active-directory-certificate-services-overview | unverified | niet live gecontroleerd
---
## Doel

Met AD CS geef je zelf certificaten uit aan gebruikers, computers en services in je domein: voor TLS (intranetwebsites, LDAPS), Wi-Fi/VPN-authenticatie, versleutelde e-mail of smartcards. Dit artikel legt de begrippen uit en geeft de basis om een enterprise CA te installeren.

## Begrippen

| Begrip | Betekenis |
| --- | --- |
| PKI | Het geheel van CA's, certificaten, sjablonen en intrekkingsinformatie |
| Root CA | Het vertrouwensanker; vertrouwen komt van deze CA |
| Issuing (subordinate) CA | Geeft certificaten uit aan eindgebruikers, ondertekend door de root |
| Enterprise CA | Geïntegreerd met Active Directory; gebruikt certificaatsjablonen en autoenrollment |
| Standalone CA | Niet aan AD gekoppeld; vaak gebruikt als offline root |
| CRL | Lijst van ingetrokken certificaten |
| CDP / AIA | Locaties waar clients de CRL en het CA-certificaat vinden |

## Ontwerpkeuzes

- In een productieomgeving gebruik je meestal een offline standalone root CA en een online enterprise issuing CA. In een klein lab of een kleine omgeving kan een enkele enterprise root CA volstaan.
- De naam van de server en het domein kun je na installatie van de CA niet zomaar wijzigen. Kies de servernaam en de CA-naam met zorg.
- Plan CDP en AIA: clients moeten de CRL via HTTP kunnen ophalen, ook buiten het domein.
- Kies sleutellengte en hash bewust (bijvoorbeeld RSA 2048 of 4096 met SHA-256).

> [!VERIFIEER] De hierboven genoemde aanbevolen sleutellengtes en de keuze voor een tweelaagse PKI zijn algemene praktijk. Controleer de actuele richtlijnen van Microsoft en je organisatie voor je een productie-PKI ontwerpt.

## Commando's

Rol installeren.

```powershell change admin
Install-WindowsFeature -Name ADCS-Cert-Authority -IncludeManagementTools
```

Een enterprise root CA configureren (voorbeeld voor een lab; pas de naam aan).

```powershell change admin
Install-AdcsCertificationAuthority -CAType EnterpriseRootCA -CACommonName 'Contoso-Root-CA' -KeyLength 4096 -HashAlgorithm SHA256 -ValidityPeriod Years -ValidityPeriodUnits 10
```

De CA controleren.

```cmd safe
certutil -ping
certutil -CAInfo
```

Het CA-certificaat tonen vanuit het certificaatarchief van de computer.

```powershell safe
Get-ChildItem Cert:\LocalMachine\My | Select-Object Subject, NotAfter, Thumbprint
```

## Verwachte uitvoer

Voorbeelduitvoer van `certutil -ping`; de tekst kan per versie verschillen.

```text output
Connecting to SRV-CA01\Contoso-Root-CA ...
Server "Contoso-Root-CA" ICertRequest2 interface is alive (16ms)
CertUtil: -ping command completed successfully.
```

## Veelvoorkomende fouten

- **Installatie met Enterprise CA mislukt door rechten.** Je account mist rechten in de forest (Enterprise Admins). Meld je aan met het juiste account.
- **Clients vertrouwen het certificaat niet.** Het root-CA-certificaat staat niet in het vertrouwde rootarchief. Bij een enterprise CA doet AD dit automatisch voor domeincomputers; buiten het domein moet je het zelf uitrollen.
- **Intrekkingscontrole mislukt.** De CRL is niet bereikbaar of verlopen. Controleer de CDP-locaties en publiceer de CRL opnieuw.
- **Servernaam is later veranderd.** Dit breekt de CA. Neem de naam bewust en leg hem vast.

## Controle achteraf

1. `certutil -ping` slaagt en de service Certificate Services (`CertSvc`) draait.
2. In de CA-console zie je de sjablonen en de map Revoked Certificates.
3. Een testcertificaat wordt uitgegeven en het keten-pad is geldig (zie het artikel over sjablonen en autoenrollment).

## Waarschuwingen

> [!WAARSCHUWING] De privésleutel van de CA is de basis van alle vertrouwen. Maak een back-up van de CA (database en sleutel) en bewaar die veilig. Raakt de sleutel verloren of in verkeerde handen, dan moet de hele PKI opnieuw.

> [!LET OP] Dit artikel is een basis. Een productie-PKI vraagt een ontwerp met een offline root, beleid voor CRL-publicatie en een herstelplan.

***

---
id: adcs-certificaatsjablonen-autoenrollment
title: AD CS: certificaatsjablonen en autoenrollment
category: windows-server
subcategory: Certificaten en PKI
description: Een certificaatsjabloon dupliceren, rechten voor autoenrollment instellen, publiceren op de CA en met een GPO automatisch certificaten laten aanvragen; controle met certutil en het certificaatarchief.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [AD CS, PKI, Group Policy, certutil]
tags: [certificaatsjabloon, certificate template, autoenrollment, auto-enrollment, certutil -pulse, certtmpl.msc, certsrv.msc, certlm.msc, pki, enroll, autoenroll, computercertificaat, webserver certificaat, gpo certificaten, certificate services client]
wp: [B1-K2-W1, P2-K2-W1]
related: [adcs-enterprise-ca-concept-installatie, gpupdate-gpresult, tls-certificaten-openssl, gpo-beheer-powershell]
rights: Rechten op de sjablonen in AD (Enterprise Admins of gedelegeerd) en beheerder op de CA
status: general
source: Microsoft Learn - Certificate autoenrollment | https://learn.microsoft.com/en-us/windows-server/identity/ad-cs/certificate-autoenrollment | unverified | niet live gecontroleerd
---
## Doel

Met een sjabloon leg je vast hoe een certificaat eruitziet en wie het mag aanvragen. Met autoenrollment vragen computers of gebruikers het certificaat zelf aan, zonder handmatig werk.

## Stappen

1. Open `certtmpl.msc` (Certificate Templates Console). Dupliceer een standaardsjabloon, bijvoorbeeld **Computer** of **Web Server**. Wijzig nooit het origineel.
2. Geef het duplicaat een eigen naam, bijvoorbeeld `Contoso Computer`.
3. Stel op het tabblad **Subject Name** en **Extensions** in wat je nodig hebt en kies een geschikte compatibiliteit.
4. Geef op het tabblad **Security** de groep (bijvoorbeeld **Domain Computers**) de rechten **Read**, **Enroll** en **Autoenroll**.
5. Publiceer het sjabloon op de CA: in `certsrv.msc` rechtermuisknop op **Certificate Templates**, **New > Certificate Template to Issue**.
6. Maak een GPO en schakel autoenrollment in onder **Computer Configuration > Policies > Windows Settings > Security Settings > Public Key Policies > Certificate Services Client - Auto-Enrollment**. Kies **Enabled** en zet de opties voor vernieuwen en bijwerken aan.
7. Koppel de GPO aan de OU met de doelcomputers.

## Commando's

Beleid vernieuwen en autoenrollment direct laten draaien.

```cmd change
gpupdate /force
certutil -pulse
```

De sjablonen tonen die op de CA zijn gepubliceerd.

```cmd safe
certutil -CATemplates
```

Certificaten op de computer bekijken.

```powershell safe
Get-ChildItem Cert:\LocalMachine\My | Select-Object Subject, NotAfter, Thumbprint, @{n='Template';e={($_.Extensions | Where-Object { $_.Oid.FriendlyName -eq 'Certificate Template Information' }).Format($false)}}
```

## Verwachte uitvoer

Voorbeelduitvoer van `certutil -CATemplates`; de namen zijn voorbeelden.

```text output
ContosoComputer: Contoso Computer -- Auto-Enroll
DirectoryEmailReplication: Directory Email Replication
DomainController: Domain Controller
Machine: Computer
CertUtil: -CATemplates command completed successfully.
```

## Veelvoorkomende fouten

- **Geen certificaat ontvangen.** Controleer in volgorde: staat het sjabloon gepubliceerd, heeft de groep Enroll én Autoenroll, is de GPO toegepast en bereikt de computer de CA?
- **Het sjabloon staat niet in de lijst bij "New > Certificate Template to Issue".** Het is nog niet gerepliceerd in AD of de compatibiliteit past niet bij de CA.
- **Certificaat wordt telkens opnieuw aangevraagd.** Het sjabloon of de GPO verlangt iets wat de computer niet kan leveren. Bekijk de Application-log (bron `CertificateServicesClient-CertEnroll`).
- **Het certificaat is niet geldig voor het beoogde doel.** Het gebruik (Enhanced Key Usage) in het sjabloon klopt niet. Pas het sjabloon aan en vraag opnieuw aan.

## Controle achteraf

1. Op de computer verschijnt het certificaat in `certlm.msc` onder **Personal > Certificates**.
2. In `certsrv.msc` staat het uitgegeven certificaat onder **Issued Certificates**.
3. Het certificaat toont een geldige keten en de gewenste naam en looptijd.

## Waarschuwingen

> [!WAARSCHUWING] Geef niet te brede rechten voor Enroll en Autoenroll. Een sjabloon waarmee iemand zelf de onderwerpnaam mag kiezen kan misbruikt worden om certificaten voor anderen uit te geven. Controleer de instelling van de onderwerpnaam en de rechten.

> [!LET OP] Een wijziging aan een sjabloon is niet terug te draaien voor al uitgegeven certificaten. Test met een testgroep.

***

---
id: dfs-namespaces-en-replicatie
title: DFS Namespaces en DFS Replication
category: windows-server
subcategory: Bestandsdiensten
description: Een domeingebaseerde DFS-namespace maken met mappen en doelen, bestanden repliceren met DFS Replication en de achterstand (backlog) bewaken met PowerShell.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [DFS, DFSN, DFSR, PowerShell]
tags: [dfs, dfsn, dfsr, distributed file system, namespace, replicatie, replication, New-DfsnRoot, New-DfsnFolder, New-DfsReplicationGroup, Get-DfsrBacklog, dfsrdiag, backlog, unc pad, \\domein\share, bestandsserver, fileserver, staging quota]
wp: [B1-K2-W1, B1-K2-W2]
related: [fileserver-agdlp-smbshare, ntfs-rechten-icacls, windows-server-backup-wbadmin, ad-replicatie-repadmin-dcdiag]
rights: Domeinbeheerder of gedelegeerde DFS-beheerder, lokale beheerder op de bestandsservers
status: general
source: Microsoft Learn - DFS Namespaces overview | https://learn.microsoft.com/en-us/windows-server/storage/dfs-namespaces/dfs-overview | unverified | niet live gecontroleerd
source: Microsoft Learn - DFS Replication overview | https://learn.microsoft.com/en-us/windows-server/storage/dfs-replication/dfsr-overview | unverified | niet live gecontroleerd
---
## Doel

- **DFS Namespaces (DFSN)** geeft gebruikers een vast pad zoals `\\contoso.local\Public\Docs`, dat naar een of meer echte shares op verschillende servers verwijst. Verhuis je een share, dan blijft het pad hetzelfde.
- **DFS Replication (DFSR)** houdt mappen op meerdere servers gelijk, bijvoorbeeld voor een tweede locatie of beschikbaarheid.

## Commando's

Rollen installeren op de bestandsservers.

```powershell change admin
Install-WindowsFeature -Name FS-DFS-Namespace, FS-DFS-Replication -IncludeManagementTools
```

Domeingebaseerde namespace maken (de share `\\SRV-FS01\Public` moet bestaan).

```powershell change admin
New-DfsnRoot -Path '\\contoso.local\Public' -TargetPath '\\SRV-FS01\Public' -Type DomainV2
```

Een map met een doel in de namespace zetten en een tweede doel toevoegen.

```powershell change
New-DfsnFolder -Path '\\contoso.local\Public\Docs' -TargetPath '\\SRV-FS01\Docs'
New-DfsnFolderTarget -Path '\\contoso.local\Public\Docs' -TargetPath '\\SRV-FS02\Docs'
```

Een replicatiegroep opzetten voor de map `Docs` tussen twee servers.

```powershell change admin
New-DfsReplicationGroup -GroupName 'RG-Docs'
Add-DfsrMember -GroupName 'RG-Docs' -ComputerName 'SRV-FS01','SRV-FS02'
Add-DfsrConnection -GroupName 'RG-Docs' -SourceComputerName 'SRV-FS01' -DestinationComputerName 'SRV-FS02'
New-DfsReplicatedFolder -GroupName 'RG-Docs' -FolderName 'Docs'
Set-DfsrMembership -GroupName 'RG-Docs' -FolderName 'Docs' -ComputerName 'SRV-FS01' -ContentPath 'D:\Shares\Docs' -PrimaryMember $true -Force
Set-DfsrMembership -GroupName 'RG-Docs' -FolderName 'Docs' -ComputerName 'SRV-FS02' -ContentPath 'D:\Shares\Docs' -Force
```

Overzicht en achterstand bekijken (alleen lezen).

```powershell safe
Get-DfsnRoot
Get-DfsnFolder -Path '\\contoso.local\Public\*'
Get-DfsrBacklog -GroupName 'RG-Docs' -FolderName 'Docs' -SourceComputerName 'SRV-FS01' -DestinationComputerName 'SRV-FS02'
```

## Verwachte uitvoer

Voorbeelduitvoer; namen en getallen verschillen.

```text output
Path                       Type      State
----                       ----      -----
\\contoso.local\Public     Domain V2 Online
```

Een lege backlog betekent dat de partner is bijgewerkt (de cmdlet geeft dan geen bestanden terug).

## Veelvoorkomende fouten

- **Replicatie start niet.** De primaire member is niet ingesteld, de partner kan de bron niet bereiken of de AD-replicatie van de DFSR-configuratie is nog niet klaar. Wacht en controleer de DFS Replication-log.
- **Grote achterstand.** De staging quota is te klein voor grote bestanden of de verbinding is traag. Vergroot de quota.
- **Gebruikers werken op twee servers tegelijk en overschrijven elkaar.** DFSR is last-writer-wins. Gebruik per map een voorkeursdoel (een actieve server) in de namespace.
- **Namespace-pad niet bereikbaar.** De namespace-server (of de share) is offline of de naamresolutie voor `\\domein` faalt.

## Controle achteraf

1. Maak een testbestand op server 1 en controleer dat het op server 2 verschijnt.
2. `Get-DfsrBacklog` geeft na enige tijd geen achterstand meer.
3. Open het UNC-pad vanaf een client en controleer de toegang.

## Waarschuwingen

> [!WAARSCHUWING] Gebruik DFSR niet voor bestanden die door meerdere servers tegelijk worden gewijzigd, zoals databases. De regel last-writer-wins kan wijzigingen kwijtmaken. Conflicten gaan naar een map ConflictAndDeleted.

> [!LET OP] Rechten (NTFS en share) worden niet vanzelf op beide servers gelijkgetrokken als je ze los instelt. Beheer ze gelijk op beide kanten.

***

---
id: rds-rollen-licenties-concept
title: Remote Desktop Services: rollen en licenties
category: windows-server
subcategory: Remote Desktop Services
description: Uitleg van de RDS-rollen (Session Host, Connection Broker, Web Access, Gateway, Licensing), het licentieconcept met RDS CAL's en de basisstappen om een sessiedeployment te maken en te bewaken.
kind: concept
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [RDS, Remote Desktop, PowerShell]
tags: [rds, remote desktop services, terminal server, session host, rdsh, connection broker, rd web access, rd gateway, rd licensing, rds cal, cal, licentiemodus, per user, per device, grace period, rdweb, remoteapp, quser, qwinsta, New-RDSessionDeployment, sessies]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [remote-desktop-inschakelen-gebruiken, windows-server-rollen-installeren, windows-firewall-regels, event-viewer-get-winevent-wevtutil]
rights: Domeinbeheerder of beheerder van de RDS-servers
status: unverified
source: Microsoft Learn - Remote Desktop Services documentation | https://learn.microsoft.com/en-us/windows-server/remote/remote-desktop-services/welcome-to-rds | unverified | niet live gecontroleerd
---
## Doel

Met Remote Desktop Services laat je meerdere gebruikers tegelijk op een server werken of laat je alleen losse applicaties (RemoteApp) zien. Dit artikel geeft het overzicht van de rollen en het licentieconcept.

## Rollen

| Rol | Taak |
| --- | --- |
| RD Session Host | De server waarop gebruikerssessies en applicaties draaien |
| RD Connection Broker | Verdeelt verbindingen en laat gebruikers terugkeren naar hun bestaande sessie |
| RD Web Access | Website met een lijst van RemoteApps en bureaubladen |
| RD Gateway | Toegang van buiten naar RDS via HTTPS |
| RD Licensing | Beheert de RDS CAL's |
| RD Virtualization Host | Voor VDI met Hyper-V |

## Licenties (concept)

- Voor gebruik van een Session Host heb je naast de Windows Server-licentie **RDS CAL's** nodig. Dat is een aparte licentie voor elke gebruiker (per user) of elk apparaat (per device).
- De licentieserver (RD Licensing) deelt de CAL's uit. De Session Hosts moeten weten welke licentieserver ze gebruiken en welke modus (per user of per device).
- Zonder licentieserver werkt RDS tijdelijk in een proefperiode (grace period). Daarna weigeren verbindingen.

> [!VERIFIEER] De lengte van de proefperiode, de precieze licentieregels per versie en wat wel of niet is toegestaan staan in de licentievoorwaarden van Microsoft. Controleer die op dat moment, laat het licentieadvies aan een licentiespecialist en neem getallen niet over uit dit artikel.

## Commando's

Rollen installeren op een Session Host (installeert alleen het feature, het maakt nog geen deployment).

```powershell change admin
Install-WindowsFeature -Name RDS-RD-Server -IncludeManagementTools
```

Een sessiedeployment maken op een domeinserver (uit de module RemoteDesktop; pas de namen aan).

```powershell change admin
New-RDSessionDeployment -ConnectionBroker 'SRV-RDCB01.contoso.local' -WebAccessServer 'SRV-RDWEB01.contoso.local' -SessionHost 'SRV-RDSH01.contoso.local'
```

Sessies en servers bekijken.

```cmd safe
quser /server:SRV-RDSH01
qwinsta /server:SRV-RDSH01
```

```powershell safe
Get-RDServer -ConnectionBroker 'SRV-RDCB01.contoso.local'
Get-RDLicenseConfiguration -ConnectionBroker 'SRV-RDCB01.contoso.local'
```

Een hangende sessie afmelden (de gebruiker verliest niet-opgeslagen werk). Het sessie-ID haal je uit `quser`.

```cmd danger admin
logoff 3 /server:SRV-RDSH01
```

## Verwachte uitvoer

Voorbeelduitvoer van `quser`.

```text output
 USERNAME     SESSIONNAME    ID  STATE   IDLE TIME  LOGON TIME
 jjansen      rdp-tcp#12      3  Active          .  12/1/2026 08:41
```

## Veelvoorkomende fouten

- **Gebruikers krijgen een licentiemelding of kunnen niet meer verbinden.** De proefperiode is voorbij of de Session Host kan de licentieserver niet bereiken. Controleer de licentieserver, de modus en de GPO.
- **Geen toegang via RDP.** De gebruiker zit niet in de groep Remote Desktop Users op de Session Host, of poort 3389 is geblokkeerd.
- **Deployment mislukt.** De servers moeten in hetzelfde domein zitten, bereikbaar zijn en je moet lokale beheerder zijn op alle betrokken servers.

## Controle achteraf

1. Een testgebruiker verbindt via RDP of RD Web Access.
2. De RD Licensing Manager laat zien dat de licentieserver is geactiveerd en CAL's bevat.
3. Op de Session Host zijn de licentie-instellingen via GPO of Server Manager ingesteld.

## Waarschuwingen

> [!WAARSCHUWING] Zet RDP (poort 3389) niet rechtstreeks open naar internet. Gebruik een RD Gateway, VPN en meervoudige authenticatie.

> [!LET OP] Zonder juiste licenties werk je buiten de voorwaarden. Regel de licenties voor je RDS in productie neemt.

***

---
id: wds-mdt-deployment-concept
title: Windows-deployment met WDS en MDT: concept en onderdelen
category: windows-server
subcategory: Deployment
description: Uitleg over netwerkinstallatie van Windows met Windows Deployment Services (PXE), de Microsoft Deployment Toolkit, boot- en installatie-images en de moderne alternatieven.
kind: concept
platform: Windows Server 2019/2022, Windows 10/11
difficulty: gemiddeld
tech: [WDS, MDT, PXE, WinPE, DISM]
tags: [wds, windows deployment services, mdt, microsoft deployment toolkit, pxe, pxe boot, netwerkboot, network boot, boot image, install image, task sequence, deployment share, adk, windows adk, winpe, autopilot, imaging, uitrol, wdsutil, zero touch, lite touch, ztI, lti]
wp: [B1-K1-W3, B1-K2-W1, P2-K1-W2]
related: [sysprep-generaliseren-windows, dism-image-capture-apply-basis, dhcp-scope-beheren, windows-server-rollen-installeren, intune-apparaatbeheer-concept]
rights: Lokale beheerder op de deployment-server; DHCP en netwerk moeten PXE toelaten
status: unverified
source: Microsoft Learn - Windows Deployment Services | https://learn.microsoft.com/en-us/windows/deployment/ | unverified | niet live gecontroleerd
---
## Doel

Dit artikel legt uit hoe je Windows over het netwerk op veel computers installeert. Het is een conceptartikel: het toont de onderdelen en de volgorde, geen volledige installatiehandleiding.

> [!VERIFIEER] Microsoft heeft aangegeven dat MDT niet meer wordt doorontwikkeld en dat WDS in nieuwere releases beperkingen kent. Controleer de actuele status op Microsoft Learn voor je een nieuwe omgeving hierop bouwt. Voor nieuwe uitrol van werkplekken is Windows Autopilot met Intune vaak het uitgangspunt.

## De onderdelen

| Onderdeel | Rol |
| --- | --- |
| Windows ADK | Levert de tools en WinPE waarmee je boot-images en antwoordbestanden maakt |
| WinPE | Minimaal besturingssysteem waarmee de installatie of het vastleggen start |
| WDS | Serverrol die PXE-boot afhandelt en boot- en installatie-images aanbiedt |
| MDT | Voegt een deployment share en task sequences toe: stappen, drivers, applicaties en instellingen |
| Boot image | Het WinPE-image dat de client via PXE start |
| Install image | Het WIM-image met Windows dat op de client komt |

## Hoe een PXE-installatie verloopt

1. De client start via het netwerk (PXE) en krijgt via DHCP een IP-adres en de locatie van de bootserver.
2. De client laadt het boot image van de WDS-server.
3. In WinPE kiest de technicus of een task sequence het install image.
4. Het image wordt op de schijf toegepast (zie het artikel over DISM), drivers en applicaties worden toegevoegd en de computer start in Windows.
5. Optioneel treedt de computer toe tot het domein en komt hij in de juiste OU.

## Commando's

De WDS-rol installeren.

```powershell change admin
Install-WindowsFeature -Name WDS -IncludeManagementTools
```

WDS initialiseren met een map voor de images. Pas het pad aan; kies een niet-systeemvolume.

```cmd change admin
wdsutil /Initialize-Server /RemInst:"D:\RemoteInstall"
```

Status van de WDS-server en de service bekijken (alleen lezen).

```powershell safe
Get-Service WDSServer
```

## Veelvoorkomende fouten

- **PXE start niet.** De client krijgt geen verwijzing naar de bootserver. Controleer DHCP-opties en of WDS en DHCP op dezelfde server staan of dat je een DHCP-relay of -opties hebt ingericht.
- **UEFI en BIOS door elkaar.** Het boot image en de bootmethode moeten bij de firmware van de client passen.
- **Netwerkdriver ontbreekt in WinPE.** De client haalt geen verbinding. Voeg de driver toe aan het boot image.
- **Image bevat verkeerde of oude drivers.** Houd een basisimage zo schoon mogelijk en voeg drivers per model toe.

## Controle achteraf

1. Een testclient start via PXE en toont het opstartmenu.
2. De installatie van het image slaagt en de client heeft de juiste naam, OU en software.
3. Documenteer de image-versie en de wijzigingen die je erin aanbrengt.

## Waarschuwingen

> [!LET OP] Een PXE-server die per ongeluk in een productienetwerk antwoordt kan computers opnieuw laten installeren. Beperk wie via PXE kan starten en test eerst in een apart netwerk.

***

---
id: windows-laps-cmdlets-beheer
title: Windows LAPS: schema, rechten en cmdlets
category: windows-server
subcategory: Beveiliging
description: Het ingebouwde Windows LAPS (Local Administrator Password Solution) voor Active Directory inrichten, het wachtwoord van de lokale beheerder opvragen en handmatig laten roteren.
kind: procedure
platform: Windows Server 2019/2022, Windows 10/11 met recente updates
difficulty: gevorderd
tech: [Windows LAPS, Active Directory, PowerShell, GPO]
tags: [laps, windows laps, local administrator password solution, lokale beheerder wachtwoord, Get-LapsADPassword, Update-LapsADSchema, Set-LapsADComputerSelfPermission, Reset-LapsPassword, Invoke-LapsPolicyProcessing, Set-LapsADReadPasswordPermission, Find-LapsADExtendedRights, ms-LAPS-Password, wachtwoordrotatie, administrator wachtwoord, legacy laps, lapsadmin]
wp: [B1-K1-W3, P2-K2-W1]
related: [wachtwoordbeleid-laps, gpo-beheer-powershell, gecompromitteerd-account-afhandelen, ad-gebruikers-groepen-powershell]
rights: Schema-uitbreiding vereist Schema Admins; rechten instellen en wachtwoorden opvragen vereist gedelegeerde rechten op de OU
status: general
source: Microsoft Learn - Windows LAPS overview | https://learn.microsoft.com/en-us/windows-server/identity/laps/laps-overview | unverified | niet live gecontroleerd
---
## Doel

Windows LAPS laat elke computer een uniek, regelmatig wisselend wachtwoord voor het lokale beheeraccount hebben. Het wachtwoord staat versleuteld in Active Directory (of in Entra ID) en alleen aangewezen beheerders kunnen het lezen. Zo geeft een gestolen lokaal wachtwoord geen toegang tot alle computers.

## Wanneer gebruik je dit?

- Alle computers hebben nu hetzelfde lokale beheerwachtwoord uit het image.
- Je wilt een gecontroleerde, gelogde manier om een lokaal beheerwachtwoord op te vragen voor een noodgeval.
- Je migreert van de oude Microsoft LAPS (aparte installatie) naar Windows LAPS.

## Voorbereiding

- Domeincontrollers en clients moeten de updates hebben waarin Windows LAPS is opgenomen. Controleer dit voor je begint.
- De schema-uitbreiding is eenmalig per forest en moet vanaf een computer met de LAPS-module worden uitgevoerd door iemand met schema-rechten.
- Bepaal in welke OU's de computers staan en welke beheergroep het wachtwoord mag lezen.

## Commando's

Het AD-schema uitbreiden (eenmalig per forest). Test eerst in een testomgeving.

```powershell change admin
Update-LapsADSchema
```

De computers in een OU toestaan hun eigen wachtwoord in AD op te slaan.

```powershell change admin
Set-LapsADComputerSelfPermission -Identity 'OU=Werkplekken,DC=contoso,DC=local'
```

Een beheergroep toestaan wachtwoorden te lezen.

```powershell change admin
Set-LapsADReadPasswordPermission -Identity 'OU=Werkplekken,DC=contoso,DC=local' -AllowedPrincipals 'CONTOSO\LAPS-Lezers'
```

Wie het wachtwoord kan lezen controleren (alleen lezen).

```powershell safe
Find-LapsADExtendedRights -Identity 'OU=Werkplekken,DC=contoso,DC=local'
```

Het wachtwoord van een computer opvragen. Dit toont een geheim; doe het alleen met reden.

```powershell safe
Get-LapsADPassword -Identity 'PC-0123' -AsPlainText
```

Het beleid op de client direct verwerken en een wachtwoordwijziging forceren.

```powershell change admin
Invoke-LapsPolicyProcessing
Reset-LapsPassword
```

## Configuratie via GPO

Het beleid staat in Computer Configuration, Policies, Administrative Templates, System, LAPS. Daar stel je onder andere in waar het wachtwoord wordt opgeslagen (Active Directory of Entra ID), de wachtwoordlengte en -complexiteit, de leeftijd waarna het wisselt en welk beheeraccount wordt beheerd.

> [!VERIFIEER] Controleer de exacte namen van de beleidsinstellingen en de ondersteunde Windows-builds op Microsoft Learn voor jouw omgeving.

## Verwachte uitvoer

Voorbeelduitvoer van `Get-LapsADPassword`; waarden zijn verzonnen.

```text output
ComputerName        : PC-0123
DistinguishedName   : CN=PC-0123,OU=Werkplekken,DC=contoso,DC=local
Account             : Administrator
Password            : <wachtwoord>
PasswordUpdateTime  : 12/1/2026 8:14:02 AM
ExpirationTimestamp : 12/31/2026 8:14:02 AM
```

## Veelvoorkomende fouten

- **Er staat geen wachtwoord in AD.** De computer heeft geen recht zijn wachtwoord op te slaan, het beleid is niet toegepast of de client kan geen domeincontroller bereiken. Gebruik `gpresult` en de LAPS-gebeurtenislog van de client (Applications and Services Logs, Microsoft, Windows, LAPS).
- **Toegang geweigerd bij `Get-LapsADPassword`.** Je account heeft geen leesrechten op de OU.
- **Oude en nieuwe LAPS tegelijk.** Het ingebouwde Windows LAPS en de oude LAPS-client niet beide actief laten op dezelfde computer.

## Controle achteraf

1. `Get-LapsADPassword` geeft voor een testcomputer een wachtwoord met een recente `PasswordUpdateTime`.
2. Na `Reset-LapsPassword` is de tijd bijgewerkt.
3. Alleen de beoogde beheergroep kan lezen (`Find-LapsADExtendedRights`).

## Waarschuwingen

> [!WAARSCHUWING] Het schema uitbreiden kan niet worden teruggedraaid. Doe het gepland, met een back-up van een domeincontroller.

> [!LET OP] Wie wachtwoorden mag lezen heeft lokale beheerrechten op die computers. Houd de groep klein en controleer het gebruik.

***

---
id: fine-grained-password-policy-pso
title: Fine-grained password policy (PSO) in Active Directory
category: windows-server
subcategory: Active Directory
description: Verschillende wachtwoordbeleiden per gebruikersgroep instellen met Password Settings Objects en controleren welk beleid een account werkelijk krijgt.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Active Directory, PowerShell, PSO]
tags: [fine-grained password policy, fgpp, pso, password settings object, wachtwoordbeleid, per groep, serviceaccounts, beheeraccounts, New-ADFineGrainedPasswordPolicy, Add-ADFineGrainedPasswordPolicySubject, Get-ADUserResultantPasswordPolicy, precedence, lockout, complexiteit, minimale lengte, default domain policy]
wp: [B1-K2-W2, P2-K2-W1]
related: [ad-gebruikers-groepen-powershell, ad-account-lockout-diagnose, wachtwoordbeleid-laps, serviceaccounts-eigenaarschap-levenscyclus]
rights: Domain Admins of gedelegeerde rechten op de container Password Settings
status: general
source: Microsoft Learn - AD DS Fine-Grained Password Policies | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/adac/introduction-to-active-directory-administrative-center-enhancements--level-100- | unverified | niet live gecontroleerd
---
## Doel

Het wachtwoordbeleid in de Default Domain Policy geldt voor het hele domein. Met fine-grained password policies maak je Password Settings Objects (PSO's) met afwijkende eisen, bijvoorbeeld een strenger beleid voor beheeraccounts en een ander voor serviceaccounts.

## Wanneer gebruik je dit?

- Beheeraccounts moeten langere wachtwoorden hebben dan gewone gebruikers.
- Serviceaccounts hebben een eigen regel voor verloop of vergrendeling.
- Een PSO mag alleen op gebruikers en globale beveiligingsgroepen worden toegepast, niet op OU's.

## Commando's

Een PSO maken voor beheeraccounts. De getallen zijn voorbeelden, geen advies.

```powershell change admin
New-ADFineGrainedPasswordPolicy -Name 'PSO-Beheerders' -Precedence 10 -MinPasswordLength 16 -ComplexityEnabled $true -PasswordHistoryCount 24 -MaxPasswordAge '60.00:00:00' -MinPasswordAge '1.00:00:00' -LockoutThreshold 5 -LockoutObservationWindow '00:30:00' -LockoutDuration '00:30:00' -ReversibleEncryptionEnabled $false
```

De PSO toepassen op een globale beveiligingsgroep.

```powershell change admin
Add-ADFineGrainedPasswordPolicySubject -Identity 'PSO-Beheerders' -Subjects 'GG-Beheerders'
```

Alle PSO's en hun voorrang bekijken (alleen lezen).

```powershell safe
Get-ADFineGrainedPasswordPolicy -Filter * | Select-Object Name, Precedence, MinPasswordLength, MaxPasswordAge
```

Controleren welk beleid een gebruiker werkelijk krijgt.

```powershell safe
Get-ADUserResultantPasswordPolicy -Identity jjansen
```

Een PSO verwijderen.

```powershell danger admin
Remove-ADFineGrainedPasswordPolicy -Identity 'PSO-Beheerders' -Confirm
```

## Verwachte uitvoer

Voorbeelduitvoer; waarden volgen uit je eigen PSO.

```text output
Name              Precedence MinPasswordLength MaxPasswordAge
----              ---------- ----------------- --------------
PSO-Beheerders            10                16 60.00:00:00
```

## Veelvoorkomende fouten

- **PSO heeft geen effect.** De gebruiker zit niet (direct of via een globale groep) in de subjects. Controleer met `Get-ADUserResultantPasswordPolicy`.
- **Meerdere PSO's op een gebruiker.** Het beleid met de laagste precedence-waarde wint. Een PSO die direct aan de gebruiker hangt gaat voor op een PSO via een groep.
- **PSO op een OU.** Dat werkt niet; gebruik een groep.
- **Gebruikers krijgen onverwacht een vergrendeling.** Pas lockout-instellingen in een PSO met zorg aan; dit kan accounts blokkeren door oude sessies of apparaten.

## Controle achteraf

1. `Get-ADUserResultantPasswordPolicy` voor een testaccount in de groep toont de PSO.
2. Een testaccount buiten de groep krijgt nog het domeinbeleid.
3. Een gebruiker kan een nieuw wachtwoord instellen dat aan de eisen voldoet.

## Waarschuwingen

> [!LET OP] Een korte maximale wachtwoordleeftijd voor serviceaccounts kan applicaties laten stoppen als niemand het wachtwoord bijwerkt. Gebruik daar waar mogelijk een gMSA.

***

---
id: ad-gezondheidscheck-procedure
title: Active Directory-gezondheidscheck: stap voor stap
category: windows-server
subcategory: Active Directory
description: Een vaste procedure om de gezondheid van een AD-omgeving te controleren: domeincontrollers, replicatie, DNS, FSMO, tijd en events, met de commando's en de signalen waar je op let.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Active Directory, dcdiag, repadmin, PowerShell]
tags: [ad health check, active directory gezondheid, dcdiag, repadmin, replsummary, netdom query fsmo, nltest, w32tm, domeincontroller controle, ad monitoring, periodieke controle, sysvol, netlogon, ad checklist, domain controller health, Get-ADDomainController]
wp: [B1-K2-W2, B1-K1-W1]
related: [ad-replicatie-repadmin-dcdiag, ad-fsmo-rollen-netdom-ntdsutil, windows-time-w32tm-ntp-domein, dns-dynamic-update-diagnose, ad-secure-channel-diagnose, event-viewer-get-winevent-wevtutil]
rights: Domeinlid met leesrechten; voor sommige tests zijn Domain Admins of lokale beheerder op de DC nodig
status: general
source: Microsoft Learn - dcdiag | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/dcdiag | unverified | niet live gecontroleerd
---
## Doel

Een korte, herhaalbare controle die je periodiek of voor een wijziging (zoals een upgrade) uitvoert. Zo ontdek je problemen met replicatie, DNS of tijd voor gebruikers ze merken.

## Wanneer gebruik je dit?

- Voor en na een wijziging aan domeincontrollers, zoals toevoegen, verwijderen of upgraden.
- Als aanmelden traag is of beleid niet toepast en je niet weet waar je moet zoeken.
- Als wekelijkse of maandelijkse routine.

## Stappen

### 1. Welke domeincontrollers zijn er?

```powershell safe
Get-ADDomainController -Filter * | Select-Object Name, Site, IPv4Address, OperatingSystem, IsGlobalCatalog
```

### 2. Replicatie

```cmd safe
repadmin /replsummary
repadmin /showrepl
```

Let op fouten en een grote waarde in de kolom met de tijd sinds de laatste succesvolle replicatie.

### 3. Algemene DC-tests

```cmd safe
dcdiag /v /c /e
```

Voor alleen DNS:

```cmd safe
dcdiag /test:dns /v
```

### 4. FSMO-rollen

```cmd safe
netdom query fsmo
```

Controleer dat alle vijf de rollen een bereikbare, gezonde DC hebben.

### 5. Tijd

```cmd safe
w32tm /monitor
```

Het tijdverschil tussen DC's en de PDC-emulator moet klein zijn, omdat Kerberos gevoelig is voor tijdverschil.

### 6. Secure channel en DC-lokalisatie

```cmd safe
nltest /dsgetdc:contoso.local
```

### 7. Events

```powershell safe
Get-WinEvent -FilterHashtable @{LogName='Directory Service'; Level=1,2,3; StartTime=(Get-Date).AddDays(-1)} -MaxEvents 50 | Select-Object TimeCreated, Id, ProviderName, Message
```

### 8. SYSVOL en NETLOGON

Controleer dat de shares `SYSVOL` en `NETLOGON` op elke DC bestaan.

```cmd safe
net share
```

## Verwachte uitvoer

Voorbeelduitvoer van `repadmin /replsummary`; getallen verschillen.

```text output
Replication Summary Start Time: 2026-12-01 09:00:00

Source DSA          largest delta    fails/total %%   error
 DC01                      04m:12s    0 /   5    0
 DC02                      07m:33s    0 /   5    0
```

## Veelvoorkomende fouten

- **Fails groter dan nul in `/replsummary`.** Bekijk met `repadmin /showrepl` welke partner en welke foutcode. Veel oorzaken zijn DNS, tijd of een firewall tussen sites.
- **`dcdiag` meldt DNS-fouten.** Controleer de DNS-instellingen van de DC en of de SRV-records bestaan.
- **Grote tijdafwijking.** Controleer de PDC-emulator en zijn tijdbron.
- **Meer meldingen dan je kunt verwerken.** Begin met replicatie en DNS: de meeste andere problemen volgen daaruit.

## Controle achteraf

1. Alle DC's staan in de lijst, replicatie heeft nul fouten.
2. `dcdiag` slaagt voor de kerntests, of je weet precies welke melding je bewust accepteert.
3. Documenteer datum, uitkomst en eventuele acties.

***

---
id: nps-radius-basis-windows
title: NPS en RADIUS: basis van Network Policy Server
category: windows-server
subcategory: Netwerktoegang
description: Wat een RADIUS-server is, hoe Network Policy Server (NPS) clients en beleid gebruikt voor Wi-Fi, VPN en 802.1X, en hoe je de rol installeert en een eerste test doet.
kind: concept
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [NPS, RADIUS, 802.1X, Active Directory]
tags: [nps, network policy server, radius, 802.1x, wifi enterprise, wpa2 enterprise, vpn authenticatie, radius client, shared secret, network policy, connection request policy, eap, peap, certificaat, authenticatie server, aaa, netwerktoegang, npas, wachtwoord radius]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [adcs-enterprise-ca-concept-installatie, windows-server-rollen-installeren, ad-gebruikers-groepen-powershell, mfa-authenticatie]
rights: Domain Admins of beheerder op de NPS-server; NPS-server moet in AD zijn geregistreerd
status: unverified
source: Microsoft Learn - Network Policy Server (NPS) | https://learn.microsoft.com/en-us/windows-server/networking/technologies/nps/nps-top | unverified | niet live gecontroleerd
---
## Doel

RADIUS is het protocol waarmee netwerkapparaten (access points, switches, VPN-servers) de aanmelding van een gebruiker of computer laten controleren bij een centrale server. NPS is de RADIUS-server van Windows Server. Hij controleert gebruikers tegen Active Directory en past beleid toe.

## Wanneer gebruik je dit?

- Je wilt Wi-Fi met persoonlijke aanmelding (WPA2/WPA3-Enterprise) in plaats van een gedeeld wachtwoord.
- Je zet 802.1X op een switch of VPN-aanmelding met domeinaccounts op.
- Je wilt beleid op basis van groepslidmaatschap, tijd of apparaat.

## Hoe het werkt

1. De client (supplicant) maakt verbinding met een RADIUS-client, zoals het access point of de switch.
2. De RADIUS-client stuurt de aanmeldgegevens (in een EAP-methode) naar NPS.
3. NPS vergelijkt het verzoek met zijn connection request policies en network policies, controleert de identiteit in AD en stuurt een goedkeuring of afwijzing terug.
4. De RADIUS-client geeft toegang of weigert die.

| Begrip | Betekenis |
| --- | --- |
| RADIUS-client | Het netwerkapparaat dat NPS bevraagt, niet de eindgebruiker |
| Shared secret | Gedeeld geheim tussen RADIUS-client en NPS |
| Network policy | Voorwaarden en rechten voor toegang, zoals groep en authenticatiemethode |
| EAP/PEAP | Methode waarmee de aanmelding wordt uitgevoerd; vraagt meestal een servercertificaat op NPS |

## Commando's

De NPS-rol installeren.

```powershell change admin
Install-WindowsFeature -Name NPAS -IncludeManagementTools
```

Controleren of de NPS-service draait (alleen lezen).

```powershell safe
Get-Service IAS
```

De NPS-configuratie exporteren als back-up.

```cmd safe admin
netsh nps export filename="D:\Backup\nps-config.xml" exportPSK=NO
```

> [!VERIFIEER] Controleer de exacte syntaxis van `netsh nps export` en de optie voor het exporteren van gedeelde geheimen op Microsoft Learn voor jouw versie.

De NPS-server registreren in Active Directory gebeurt in de NPS-console (rechtsklik op NPS (Local), Register server in Active Directory).

## Veelvoorkomende fouten

- **Clients worden altijd geweigerd.** Het shared secret verschilt tussen apparaat en NPS, het IP-adres van de RADIUS-client staat niet bij NPS of het account heeft geen inbelrechten/toegang.
- **Certificaatfout bij PEAP.** NPS heeft geen geldig servercertificaat of de clients vertrouwen de uitgevende CA niet. Zie het artikel over AD CS.
- **Geen logboek.** Bij een weigering schrijft NPS een gebeurtenis in het Windows-beveiligingslogboek. Zoek daar naar de reden van de weigering.
- **Firewall.** De RADIUS-poorten (standaard UDP 1812 en 1813) moeten tussen apparaat en NPS openstaan.

## Controle achteraf

1. Een testgebruiker kan zich aanmelden op het draadloze netwerk of de VPN.
2. In het beveiligingslogboek van NPS staat een gebeurtenis voor toegestane toegang.
3. Een gebruiker buiten de toegestane groep wordt geweigerd.

## Waarschuwingen

> [!LET OP] Gebruik per RADIUS-client een eigen, lang shared secret en bewaar het in een wachtwoordkluis. Plan een tweede NPS-server voor redundantie, anders valt bij uitval ook de aanmelding op Wi-Fi weg.

***

---
id: printserver-print-management-add-printer
title: Printserver inrichten met Print Management en Add-Printer
category: windows-server
subcategory: Printen
description: Een Windows-printserver installeren, printerpoort, driver en gedeelde printer aanmaken met PowerShell, printers op clients verbinden en een vastgelopen printwachtrij herstellen.
kind: procedure
platform: Windows Server 2019/2022, Windows 10/11
difficulty: gemiddeld
tech: [Print Server, Print Management, PowerShell, Spooler]
tags: [printserver, print server, print management, printmanagement.msc, Add-Printer, Add-PrinterPort, Add-PrinterDriver, Get-Printer, Get-PrintJob, Remove-PrintJob, spooler, print spooler, wachtrij vast, printer delen, gedeelde printer, printerdriver, tcp/ip poort, printer publiceren, point and print, printnightmare]
wp: [B1-K1-W3, B1-K2-W1, B1-K1-W1]
related: [windows-printerbeheer-powershell, services-processen-beheren, windows-server-rollen-installeren, gpo-beheer-powershell]
rights: Lokale beheerder op de printserver; verbinden met een gedeelde printer kan vaak als gewone gebruiker
status: general
source: Microsoft Learn - PrintManagement module | https://learn.microsoft.com/en-us/powershell/module/printmanagement/ | unverified | niet live gecontroleerd
---
## Doel

Een centrale printserver beheert printers, drivers en wachtrijen op een plek. Gebruikers verbinden met `\\printserver\printernaam` in plaats van met elke printer afzonderlijk.

## Wanneer gebruik je dit?

- Je wilt printers voor een afdeling centraal beheren en delen.
- Een printerdriver moet op een plek worden bijgewerkt.
- De printwachtrij is vastgelopen en je moet opdrachten opruimen.

## Voorbereiding

- Geef de printer een vast IP-adres of een DHCP-reservering.
- Download de juiste driver (bij voorkeur van de fabrikant, 64-bit) en test die op een aparte printserver of testprinter.
- Beperk wie lokaal op de server mag beheren; gebruik een groep.

## Commando's

De rol installeren.

```powershell change admin
Install-WindowsFeature -Name Print-Server -IncludeManagementTools
```

Poort, driver en printer aanmaken en delen. De drivernaam moet exact overeenkomen met een geinstalleerde driver (zie `Get-PrinterDriver`).

```powershell change admin
Add-PrinterPort -Name 'IP_192.168.10.50' -PrinterHostAddress '192.168.10.50'
Add-PrinterDriver -Name 'Voorbeeld Universal Driver'
Add-Printer -Name 'AFD-Boekhouding' -DriverName 'Voorbeeld Universal Driver' -PortName 'IP_192.168.10.50' -Shared -ShareName 'AFD-Boekhouding'
```

Printers, drivers en wachtrij bekijken (alleen lezen).

```powershell safe
Get-Printer | Select-Object Name, DriverName, PortName, Shared, PrinterStatus
Get-PrinterDriver | Select-Object Name, Manufacturer
Get-PrintJob -PrinterName 'AFD-Boekhouding'
```

Een vastgelopen opdracht verwijderen. De gebruiker verliest die printopdracht.

```powershell change admin
Get-PrintJob -PrinterName 'AFD-Boekhouding' | Remove-PrintJob
```

De spooler herstarten als de wachtrij blijft hangen.

```powershell change admin
Restart-Service -Name Spooler
```

Op een client met de gedeelde printer verbinden.

```powershell change
Add-Printer -ConnectionName '\\SRV-PRINT01\AFD-Boekhouding'
```

Een printer verwijderen.

```powershell danger admin
Remove-Printer -Name 'AFD-Boekhouding'
```

De grafische beheerconsole start je met `printmanagement.msc`.

## Verwachte uitvoer

Voorbeelduitvoer van `Get-Printer`.

```text output
Name             DriverName                  PortName            Shared PrinterStatus
----             ----------                  --------            ------ -------------
AFD-Boekhouding  Voorbeeld Universal Driver  IP_192.168.10.50      True Normal
```

## Veelvoorkomende fouten

- **Drivernaam niet gevonden.** De driver staat niet in het driver-archief. Installeer eerst de driver met het installatiepakket of `pnputil`, en gebruik de exacte naam uit `Get-PrinterDriver`.
- **Clients kunnen geen driver installeren.** Recente Windows-versies beperken het installeren van printerdrivers door gewone gebruikers (de maatregelen na de PrintNightmare-kwetsbaarheid). Rol de driver uit via beleid of laat een beheerder de verbinding maken.
- **Printer toont Offline.** Controleer IP, poort en of de printer bereikbaar is. Controleer ook of SNMP-statuscontrole op de poort de printer ten onrechte offline meldt.
- **Spooler start telkens vast.** Een beschadigd bestand in de spoolmap kan de oorzaak zijn. Stop de spooler, verwijder de bestanden in de spoolmap en start hem weer.

> [!VERIFIEER] Controleer de actuele regels voor point-and-print en driverinstallatie op Microsoft Learn voor jouw Windows-versie.

## Controle achteraf

1. De printer toont een status Normal en een testpagina wordt geprint.
2. Een gebruiker kan via `\\server\naam` verbinden.
3. Documenteer driverversie, poort en wie de printer beheert.

## Waarschuwingen

> [!WAARSCHUWING] Zet de spooler-service uit op domeincontrollers en servers die niet printen. De spooler was het doelwit van meerdere kwetsbaarheden.

***

---
id: failover-clustering-concept-quorum
title: Failover Clustering: concept, quorum en eerste cluster
category: windows-server
subcategory: Hoge beschikbaarheid
description: Uitleg over Windows Failover Clustering (nodes, rollen, quorum, witness, gedeelde opslag), de voorbereiding, het valideren en aanmaken van een cluster en het veilig onderhouden van nodes.
kind: concept
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Failover Clustering, PowerShell, Hyper-V]
tags: [failover cluster, failover clustering, cluster, hoge beschikbaarheid, high availability, ha, quorum, witness, file share witness, cloud witness, node, cluster shared volumes, csv, Test-Cluster, New-Cluster, Get-ClusterNode, Suspend-ClusterNode, Move-ClusterGroup, split brain, windows cluster]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [windows-cluster-status-nodes, hyperv-replica-live-migration-cluster, iscsi-nas-san-concepten, windows-server-rollen-installeren]
rights: Beheerder op alle nodes; clusteraccount heeft rechten in AD om het cluster-object te maken
status: general
source: Microsoft Learn - Failover Clustering in Windows Server | https://learn.microsoft.com/en-us/windows-server/failover-clustering/failover-clustering-overview | unverified | niet live gecontroleerd
---
## Doel

Een failover cluster is een groep servers (nodes) die samen een rol draaien, zoals een virtuele machine of een bestandsserver. Valt een node uit, dan neemt een andere node de rol over met korte onderbreking. Dit artikel legt de begrippen uit en toont de basisstappen.

## Begrippen

| Begrip | Betekenis |
| --- | --- |
| Node | Een server in het cluster |
| Rol (clustered role) | De dienst of VM die het cluster beschikbaar houdt |
| Quorum | De regel waarmee het cluster bepaalt of het genoeg stemmen heeft om te blijven draaien |
| Witness | Extra stem (bestandsshare, schijf of cloud) om bij een even aantal nodes een meerderheid te krijgen |
| CSV | Cluster Shared Volume: gedeelde schijf waarop meerdere nodes tegelijk VM's draaien |
| Split brain | Situatie waarin delen van het cluster denken dat zij het cluster zijn; quorum voorkomt dit |

## Wanneer gebruik je dit?

- Een dienst of VM mag niet lang uitvallen als een server uitvalt.
- Je wilt servers zonder downtime onderhouden door rollen te verplaatsen.
- Failover clustering vervangt geen back-up en beschermt niet tegen fouten in de data zelf.

## Voorbereiding

- Gelijke hardware en gelijke Windows-versie en updates op alle nodes.
- Gedeelde opslag of Storage Spaces Direct, afhankelijk van het ontwerp.
- Alle nodes lid van hetzelfde domein, met goede DNS, tijd en netwerkredundantie.
- Een witness: bij een even aantal nodes is die in de praktijk nodig.

## Commando's

De functie installeren op elke node.

```powershell change admin
Install-WindowsFeature -Name Failover-Clustering -IncludeManagementTools
```

Het cluster valideren voor je het maakt. Lees het rapport zorgvuldig.

```powershell safe admin
Test-Cluster -Node 'SRV-N1','SRV-N2'
```

Het cluster aanmaken.

```powershell change admin
New-Cluster -Name 'CL-HV01' -Node 'SRV-N1','SRV-N2' -StaticAddress '192.168.10.60'
```

Een file share witness instellen.

```powershell change admin
Set-ClusterQuorum -FileShareWitness '\\SRV-FS01\Witness$'
```

Status bekijken (alleen lezen).

```powershell safe
Get-ClusterNode | Select-Object Name, State
Get-ClusterGroup | Select-Object Name, OwnerNode, State
Get-ClusterQuorum
```

Een node leegmaken voor onderhoud: rollen verhuizen naar een andere node.

```powershell change admin
Suspend-ClusterNode -Name 'SRV-N1' -Drain
```

Na het onderhoud de node weer in gebruik nemen.

```powershell change admin
Resume-ClusterNode -Name 'SRV-N1'
```

Een rol handmatig verplaatsen.

```powershell change admin
Move-ClusterGroup -Name 'VM-APP01' -Node 'SRV-N2'
```

## Verwachte uitvoer

Voorbeelduitvoer van `Get-ClusterNode`.

```text output
Name    State
----    -----
SRV-N1  Up
SRV-N2  Up
```

## Veelvoorkomende fouten

- **Test-Cluster geeft waarschuwingen of fouten.** Los fouten op voor je het cluster maakt. Waarschuwingen over opslag of netwerken moet je beoordelen en niet blind negeren.
- **Cluster valt uit na uitval van een node.** Het quorum is niet goed ontworpen, bijvoorbeeld bij twee nodes zonder witness.
- **Maken van het cluster mislukt.** Het account heeft geen recht om computerobjecten aan te maken in de OU, of de naam bestaat al in AD.
- **Rol blijft in Failed staan.** Bekijk de clusterlogboeken en de gebeurtenissen van de rol, bijvoorbeeld een schijf die niet beschikbaar is.

## Controle achteraf

1. Alle nodes zijn Up en `Test-Cluster` is zonder fouten.
2. Een testrol laat zich naar een andere node verplaatsen en terug.
3. Het uitzetten van een node (in een testperiode) laat de rol netjes overnemen.

## Waarschuwingen

> [!LET OP] Haal nooit zomaar de stekker uit een node of schijf van een productiecluster. Gebruik Suspend-ClusterNode voor onderhoud en test failover in een onderhoudsvenster.

***

---
id: hyperv-replica-failover-procedure
title: Hyper-V Replica instellen en failover uitvoeren
category: windows-server
subcategory: Virtualisatie
description: Replicatie van een VM naar een tweede Hyper-V-host inschakelen, de status controleren en een geplande of ongeplande failover uitvoeren met PowerShell.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Hyper-V, Hyper-V Replica, PowerShell]
tags: [hyper-v replica, replicatie, disaster recovery, dr, failover, Enable-VMReplication, Start-VMInitialReplication, Start-VMFailover, Complete-VMFailover, Set-VMReplication, reverse replication, Get-VMReplication, Measure-VMReplication, geplande failover, planned failover, unplanned failover, replica server]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [hyperv-replica-live-migration-cluster, hyperv-vm-aanmaken-powershell, backup-testen-hersteltest-draaiboek, ha-dr-p2v-v2v-concept]
rights: Hyper-V-beheerder op primaire en replica-host
status: unverified
source: Microsoft Learn - Hyper-V Replica | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/manage/set-up-hyper-v-replica | unverified | niet live gecontroleerd
---
## Doel

Hyper-V Replica kopieert wijzigingen van een VM asynchroon naar een tweede host, zodat je bij uitval van de primaire locatie de VM daar kunt starten. Het is een herstelmaatregel, geen vervanging van een back-up.

> [!VERIFIEER] Controleer de syntaxis en de vereisten (authenticatie, certificaten, firewallregels) op Microsoft Learn voor jouw versie voor je dit in productie gebruikt.

## Wanneer gebruik je dit?

- Je wilt een VM op een tweede locatie klaar hebben voor noodgevallen.
- Je test een geplande failover bij onderhoud van de primaire host.

## Voorbereiding

- Op de replica-host moet replicatie zijn toegestaan en moet de firewallregel voor de replicatieservice aan staan.
- Binnen een domein kun je Kerberos (HTTP) gebruiken. Tussen domeinen is certificaatauthenticatie (HTTPS) nodig.
- Voldoende schijfruimte en bandbreedte op de replica-host.

## Commando's

Op de replica-host ontvangen van replicatie toestaan.

```powershell change admin
Set-VMReplicationServer -ReplicationEnabled $true -AllowedAuthenticationType Kerberos -ReplicationAllowedFromAnyServer $true -DefaultStorageLocation 'D:\Replica'
Enable-NetFirewallRule -DisplayName 'Hyper-V Replica HTTP Listener (TCP-In)'
```

Op de primaire host de replicatie van een VM inschakelen en de eerste kopie starten.

```powershell change admin
Enable-VMReplication -VMName 'APP01' -ReplicaServerName 'HV02.contoso.local' -ReplicaServerPort 80 -AuthenticationType Kerberos
Start-VMInitialReplication -VMName 'APP01'
```

De status bekijken (alleen lezen).

```powershell safe
Get-VMReplication -VMName 'APP01'
Measure-VMReplication -VMName 'APP01'
```

De verbinding testen.

```powershell safe admin
Test-VMReplicationConnection -ReplicaServerName 'HV02.contoso.local' -ReplicaServerPort 80 -AuthenticationType Kerberos
```

Geplande failover: stop de VM en bereid failover voor op de primaire host.

```powershell danger admin
Stop-VM -Name 'APP01'
Start-VMFailover -VMName 'APP01' -Prepare
```

Daarna op de replica-host failover uitvoeren, replicatie omkeren en de VM starten.

```powershell danger admin
Start-VMFailover -VMName 'APP01'
Set-VMReplication -VMName 'APP01' -Reverse
Start-VM -Name 'APP01'
```

Ongeplande failover: op de replica-host starten en de failover bevestigen.

```powershell danger admin
Start-VMFailover -VMName 'APP01'
Complete-VMFailover -VMName 'APP01'
Start-VM -Name 'APP01'
```

## Verwachte uitvoer

Voorbeelduitvoer van `Get-VMReplication`; waarden verschillen.

```text output
VMName State   Health Mode    FrequencySec PrimaryServer ReplicaServer
------ -----   ------ ----    ------------ ------------- -------------
APP01  Enabled Normal Primary          300 HV01          HV02.contoso.local
```

## Veelvoorkomende fouten

- **Status Warning of Critical.** De replicatie loopt achter of er is een netwerkprobleem. Bekijk `Measure-VMReplication` en het Hyper-V-VMMS-logboek.
- **Failover zonder voorbereiding.** Bij een ongeplande failover kun je de laatste wijzigingen kwijt, tot de replicatiefrequentie.
- **Netwerk bij de replica.** Op de replica-locatie is vaak een ander IP-bereik nodig; plan de failover-TCP/IP-instellingen en de DNS-aanpassing vooraf.
- **Dubbele VM's actief.** Zorg dat de oorspronkelijke VM niet ook nog draait, om dubbele IP-adressen en gegevensconflicten te voorkomen.

## Controle achteraf

1. Na de failover draait de VM op de replica-host en bereikt de applicatie de gebruikers.
2. Het omkeren van de replicatie is geslaagd en de status is Normal.
3. Documenteer de duur, de dataverlies-grens en de lessen.

## Waarschuwingen

> [!GEVAAR] Een ongeplande failover accepteert dataverlies en kan niet zomaar worden teruggedraaid. Voer die alleen uit als de primaire locatie echt niet beschikbaar is en leg de beslissing vast.

***

---
id: winrm-enable-psremoting-troubleshooting
title: WinRM en PowerShell Remoting inschakelen en troubleshooten
category: windows-server
subcategory: Beheer op afstand
description: PowerShell Remoting via WinRM inschakelen met Enable-PSRemoting, verbinden met Enter-PSSession en Invoke-Command, TrustedHosts begrijpen en veelvoorkomende verbindingsfouten oplossen.
kind: troubleshooting
platform: Windows Server 2019/2022, Windows 10/11
difficulty: gemiddeld
tech: [WinRM, PowerShell, WSMan]
tags: [winrm, powershell remoting, psremoting, Enable-PSRemoting, Enter-PSSession, Invoke-Command, Test-WSMan, trustedhosts, wsman, 5985, 5986, kerberos, remote beheren, new-pssession, winrm quickconfig, access denied, publiek netwerkprofiel, SkipNetworkProfileCheck, remoting werkt niet]
wp: [B1-K1-W3, B1-K2-W2, P2-K1-W2]
related: [powershell-remoting-invoke-command, remote-desktop-inschakelen-gebruiken, windows-firewall-regels, rsat-installeren-windows-server]
rights: Lokale beheerder op de doelcomputer om remoting in te schakelen; voor gebruik lid van Administrators of Remote Management Users
status: general
source: Microsoft Learn - about_Remote_Troubleshooting | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_remote_troubleshooting | unverified | niet live gecontroleerd
---
## Doel

PowerShell Remoting gebruikt WinRM (Windows Remote Management) om commando's op andere computers uit te voeren. Op Windows Server is het in recente versies standaard ingeschakeld; op clients meestal niet.

## Wanneer gebruik je dit?

- Je wilt op afstand beheren zonder RDP-sessie.
- `Enter-PSSession` of `Invoke-Command` geeft een verbindingsfout.
- Je bouwt beheerscripts die op meerdere servers draaien.

## Commando's

Remoting op de doelcomputer inschakelen. Dit start WinRM en maakt firewallregels en een listener.

```powershell change admin
Enable-PSRemoting -Force
```

Op een computer met het netwerkprofiel Public weigert het commando. Zet het profiel bij voorkeur op Private of Domain. Pas als het niet anders kan sla je de controle over:

```powershell change admin
Enable-PSRemoting -SkipNetworkProfileCheck -Force
```

Vanaf de beheercomputer controleren of WinRM antwoordt (alleen lezen).

```powershell safe
Test-WSMan -ComputerName SRV-APP01
```

Een interactieve sessie openen en verlaten.

```powershell change
Enter-PSSession -ComputerName SRV-APP01 -Credential (Get-Credential)
Exit-PSSession
```

Een commando op meerdere servers uitvoeren.

```powershell safe
Invoke-Command -ComputerName SRV-APP01, SRV-APP02 -ScriptBlock { Get-Service -Name Spooler }
```

De WinRM-configuratie en listeners bekijken (alleen lezen).

```cmd safe admin
winrm enumerate winrm/config/listener
```

TrustedHosts bekijken en aanpassen. Dit is nodig bij verbinding met een IP-adres of een computer buiten het domein, en verlaagt de beveiliging.

```powershell safe
Get-Item WSMan:\localhost\Client\TrustedHosts
```

```powershell change admin
Set-Item WSMan:\localhost\Client\TrustedHosts -Value 'srv-test01' -Concatenate
```

## Hoe authenticatie werkt

Binnen een domein gebruikt WinRM Kerberos, mits je de computernaam (FQDN of korte naam) gebruikt. Met een IP-adres valt het terug op NTLM, dat standaard alleen werkt als de doelcomputer in de TrustedHosts staat of je HTTPS gebruikt. De poorten zijn standaard TCP 5985 (HTTP) en 5986 (HTTPS).

## Veelvoorkomende fouten

- **Verbinding mislukt, firewall.** Poort 5985 is geblokkeerd of de firewallregel voor Windows Remote Management is uit. Controleer de firewall op de doelcomputer.
- **Toegang geweigerd.** Het account is geen lid van de lokale groep Administrators of Remote Management Users op de doelcomputer.
- **Fout bij verbinden op IP-adres.** Gebruik de naam in plaats van het IP-adres, of voeg het adres bij TrustedHosts toe, of gebruik HTTPS.
- **Double-hop.** Vanuit een remote sessie bij een derde systeem aanmelden met je eigen rechten mislukt. Los dit op met een passend ontwerp (bijvoorbeeld beperkte delegatie) in plaats van wachtwoorden mee te sturen.
- **WinRM-service draait niet.** Controleer met `Get-Service WinRM`.

## Controle achteraf

1. `Test-WSMan` geeft een antwoord met productgegevens.
2. `Invoke-Command` geeft de verwachte uitvoer van de doelcomputer.
3. TrustedHosts bevat alleen wat nodig is.

## Waarschuwingen

> [!WAARSCHUWING] Zet TrustedHosts niet op `*`. Dat schakelt de controle op de identiteit van de doelcomputer uit en maakt je gevoelig voor onderschepping van aanmeldgegevens.

***

---
id: bitlocker-script-herstelsleutel-ad-backup
title: BitLocker inschakelen met manage-bde en PowerShell, met sleutel in AD
category: windows
subcategory: Beveiliging
description: BitLocker op een computer inschakelen met manage-bde of Enable-BitLocker, het herstelwachtwoord veiligstellen in Active Directory en de status controleren.
kind: procedure
platform: Windows 10/11 Pro/Enterprise, Windows Server 2019/2022
difficulty: gevorderd
tech: [BitLocker, manage-bde, PowerShell, Active Directory, TPM]
tags: [bitlocker, manage-bde, Enable-BitLocker, herstelsleutel, recovery key, herstelwachtwoord, recovery password, Backup-BitLockerKeyToActiveDirectory, Get-BitLockerVolume, tpm, xts-aes, schijfversleuteling, protectors, key protector, gpo bitlocker, bitlocker ad backup, Add-BitLockerKeyProtector, encryptie]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-bitlocker-schijfversleuteling, windows-bitlocker-herstelprompt, windows-register-reg-commando, hardening-checklist-windows-linux]
rights: Lokale beheerder; schrijven naar AD vereist dat het beleid en de rechten voor het opslaan van herstelgegevens zijn ingericht
status: unverified
source: Microsoft Learn - BitLocker overview | https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/ | unverified | niet live gecontroleerd
---
## Doel

Dit artikel toont hoe je BitLocker met de opdrachtregel inschakelt, zodat je het kunt scripten, en hoe je ervoor zorgt dat het herstelwachtwoord veilig bewaard is voor je er van afhankelijk wordt.

> [!GEVAAR] Zonder herstelsleutel zijn de gegevens na een BitLocker-vergrendeling in de praktijk niet meer te herstellen. Zorg dat de herstelsleutel is opgeslagen op een plek buiten de computer voor je het systeem in gebruik neemt.

> [!VERIFIEER] Controleer de volgorde en de opties (TPM-eisen, versleutelingsmethode, UsedSpaceOnly) op Microsoft Learn voor jouw Windows-versie en test op een testcomputer.

## Wanneer gebruik je dit?

- Je wilt BitLocker op meerdere laptops scripten of via een taak uitrollen.
- Je wilt controleren of een volume versleuteld is en welke protectors bestaan.
- Je wilt herstelwachtwoorden naar AD laten schrijven.

## Voorbereiding

- Controleer of de computer een TPM heeft en actief is (`Get-Tpm`).
- Stel via GPO in dat BitLocker herstelgegevens in AD opslaat (Computer Configuration, Administrative Templates, Windows Components, BitLocker Drive Encryption). Zonder dit beleid schrijft de computer niets weg.
- Maak een back-up van belangrijke gegevens.

## Commando's

De status bekijken (alleen lezen).

```cmd safe admin
manage-bde -status
```

```powershell safe admin
Get-BitLockerVolume | Select-Object MountPoint, VolumeStatus, ProtectionStatus, EncryptionMethod, EncryptionPercentage
```

De protectors van het systeemvolume tonen (alleen lezen).

```cmd safe admin
manage-bde -protectors -get C:
```

BitLocker inschakelen met een TPM-protector, alleen gebruikte ruimte versleutelen.

```powershell change admin
Enable-BitLocker -MountPoint 'C:' -EncryptionMethod XtsAes256 -UsedSpaceOnly -TpmProtector
```

Een herstelwachtwoord als protector toevoegen.

```powershell change admin
Add-BitLockerKeyProtector -MountPoint 'C:' -RecoveryPasswordProtector
```

Het herstelwachtwoord naar Active Directory schrijven. Zoek eerst het ID van de protector.

```powershell change admin
$volume = Get-BitLockerVolume -MountPoint 'C:'
$id = ($volume.KeyProtector | Where-Object KeyProtectorType -eq 'RecoveryPassword').KeyProtectorId
Backup-BitLockerKeyToActiveDirectory -MountPoint 'C:' -KeyProtectorId $id
```

BitLocker uitschakelen en het volume ontsleutelen.

```cmd danger admin
manage-bde -off C:
```

## Verwachte uitvoer

Voorbeelduitvoer van `Get-BitLockerVolume`; waarden verschillen.

```text output
MountPoint VolumeStatus          ProtectionStatus EncryptionMethod EncryptionPercentage
---------- ------------          ---------------- ---------------- --------------------
C:         FullyEncrypted        On               XtsAes256                         100
```

## Veelvoorkomende fouten

- **Inschakelen mislukt: geen TPM of TPM niet klaar.** Controleer de firmware-instellingen en `Get-Tpm`. Zonder TPM is een aanvullend beleid en een wachtwoord of USB-sleutel nodig.
- **Herstelsleutel staat niet in AD.** Het beleid voor opslaan in AD ontbreekt, de computer bereikt geen domeincontroller of de rechten ontbreken.
- **Herstelscherm na een firmware- of bootwijziging.** Dit is de bedoeling. Zie het artikel over het herstelscherm.
- **Versleuteling duurt lang.** Met `-UsedSpaceOnly` gaat het sneller, maar bevat vrije ruimte oude gegevens die later alsnog zichtbaar kunnen zijn bij forensisch onderzoek.

## Controle achteraf

1. `ProtectionStatus` is On en `VolumeStatus` is FullyEncrypted.
2. Het herstelwachtwoord is terug te vinden in AD bij het computerobject (het tabblad BitLocker Recovery) of op de afgesproken plek.
3. Een herstelproef op een testcomputer is gelukt.

## Waarschuwingen

> [!WAARSCHUWING] Bewaar herstelwachtwoorden nooit in de e-mail of in een bestand op dezelfde schijf. Beperk wie ze uit AD mag lezen.

***

---
id: register-veilig-wijzigen-powershell-backup
title: Windows-register veilig wijzigen: back-up, PowerShell en terugdraaien
category: windows
subcategory: Systeembeheer
description: Registersleutels en -waarden lezen, exporteren, wijzigen en terugzetten met reg.exe en de PowerShell-registerprovider, met de risico's en de back-upstappen die je vooraf neemt.
kind: procedure
platform: Windows 10/11, Windows Server 2019/2022
difficulty: gemiddeld
tech: [Registry, reg.exe, PowerShell]
tags: [register, registry, regedit, reg query, reg add, reg delete, reg export, reg import, Get-ItemProperty, Set-ItemProperty, New-ItemProperty, Remove-ItemProperty, HKLM, HKCU, HKU, hkey_local_machine, REG_DWORD, REG_SZ, wow6432node, registerback-up, registersleutel, registerwaarde, regedit exporteren]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-register-reg-commando, gpupdate-gpresult, windows-systeemherstel-herstelpunt, powershell-basis]
rights: Lezen kan meestal als gewone gebruiker; schrijven naar HKLM vraagt een verhoogde sessie
status: general
source: Microsoft Learn - reg commando | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/reg | unverified | niet live gecontroleerd
---
## Doel

Het register bevat instellingen van Windows en programma's. Een verkeerde wijziging kan een computer instabiel maken. Dit artikel laat een veilige werkwijze zien: eerst lezen, dan exporteren, dan pas wijzigen, en weten hoe je terugdraait.

## Wanneer gebruik je dit?

- Een instelling is niet via beleid of een gewone console te wijzigen.
- Je wilt een registerwaarde controleren op een of meer computers.
- Je past een instelling aan waar een leverancier een registerwaarde voor noemt.

> [!WAARSCHUWING] Wijzig het register alleen als je weet wat de waarde doet. Gebruik waar het kan Group Policy in plaats van handmatige wijzigingen.

## Commando's

Een sleutel of waarde lezen (alleen lezen).

```cmd safe
reg query "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion" /v ProductName
```

Dezelfde waarde in PowerShell.

```powershell safe
Get-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion' -Name ProductName, CurrentBuild
```

Een back-up van een sleutel maken voor je wijzigt. Het `.reg`-bestand kun je later terugzetten.

```cmd change
reg export "HKLM\SOFTWARE\Contoso" C:\Backup\contoso.reg /y
```

Een waarde aanmaken of aanpassen met reg.exe.

```cmd change admin
reg add "HKLM\SOFTWARE\Contoso" /v Instelling /t REG_DWORD /d 1 /f
```

Hetzelfde met PowerShell.

```powershell change admin
New-Item -Path 'HKLM:\SOFTWARE\Contoso' -Force | Out-Null
New-ItemProperty -Path 'HKLM:\SOFTWARE\Contoso' -Name 'Instelling' -PropertyType DWord -Value 1 -Force
```

Een bestaande waarde aanpassen.

```powershell change admin
Set-ItemProperty -Path 'HKLM:\SOFTWARE\Contoso' -Name 'Instelling' -Value 0
```

De back-up terugzetten.

```cmd change admin
reg import C:\Backup\contoso.reg
```

Een waarde of hele sleutel verwijderen. Dit kan niet ongedaan worden gemaakt zonder back-up.

```powershell danger admin
Remove-ItemProperty -Path 'HKLM:\SOFTWARE\Contoso' -Name 'Instelling'
```

```cmd danger admin
reg delete "HKLM\SOFTWARE\Contoso" /f
```

Gebruikersinstellingen van andere aangemelde gebruikers staan onder HKU. Maak daarvoor een PowerShell-schijf.

```powershell safe
New-PSDrive -Name HKU -PSProvider Registry -Root HKEY_USERS | Out-Null
Get-ChildItem HKU:\ | Select-Object Name
```

## Belangrijke begrippen

| Onderdeel | Betekenis |
| --- | --- |
| HKLM | Instellingen voor de hele computer |
| HKCU | Instellingen voor de aangemelde gebruiker |
| REG_SZ, REG_DWORD, REG_MULTI_SZ | Waardetypes: tekst, 32-bit getal, lijst met teksten |
| WOW6432Node | Plek waar 32-bit programma's op 64-bit Windows hun HKLM\SOFTWARE-instellingen zien |

## Veelvoorkomende fouten

- **Toegang geweigerd.** Je sessie is niet verhoogd of de sleutel is beveiligd. Pas rechten op systeemsleutels niet zomaar aan.
- **Waarde staat er wel, maar het programma gebruikt hem niet.** Een 32-bit programma kijkt onder WOW6432Node, of de instelling wordt via beleid (en dus uit een ander pad) overschreven.
- **Verkeerd type.** Een tekstwaarde waar het programma een getal verwacht werkt niet. Gebruik het type uit de documentatie.
- **Wijziging verdwijnt.** Group Policy of een beheertool zet de waarde terug.

## Controle achteraf

1. Lees de waarde terug met `reg query` of `Get-ItemProperty`.
2. Test het gedrag van het programma of de dienst, zo nodig na een herstart van de dienst.
3. Bewaar de `.reg`-back-up en noteer wie wat wanneer heeft gewijzigd.

## Waarschuwingen

> [!GEVAAR] Verwijder of wijzig geen sleutels in HKLM\SYSTEM of onder het opstartgedeelte zonder een systeemherstelpunt of back-up. Een fout kan voorkomen dat Windows opstart.

***

---
id: windows-update-client-logboek-reset
title: Windows Update op clients en servers: logboeken, status en componenten resetten
category: windows
subcategory: Updatebeheer
description: Onderzoeken waarom Windows Update faalt: services en logboeken controleren, geinstalleerde updates bekijken en verwijderen, en de updatecomponenten veilig resetten door de cachemap te hernoemen.
kind: troubleshooting
platform: Windows 10/11, Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Update, PowerShell, wusa, DISM]
tags: [windows update, wuauserv, bits, softwaredistribution, catroot2, Get-HotFix, wusa, Get-WindowsUpdateLog, windowsupdate.log, update mislukt, update hangt, 0x80070002, 0x800f0922, update reset, updatecomponenten resetten, kb verwijderen, update geschiedenis, WindowsUpdateClient, patch probleem]
wp: [B1-K1-W1, B1-K2-W2, B1-K3-W2]
related: [windows-update-hotfix-wusa, sfc-dism-systeembestanden-herstellen, wsus-client-reporting-diagnose, patchmanagement-procedure]
rights: Lokale beheerder
status: general
source: Microsoft Learn - Windows Update troubleshooting | https://learn.microsoft.com/en-us/troubleshoot/windows-client/installing-updates-features-roles/windows-update-issues-troubleshooting | unverified | niet live gecontroleerd
---
## Doel

Een systematische aanpak als updates niet installeren, blijven hangen of steeds opnieuw verschijnen. Je begint met lezen en kijken en gaat pas daarna resetten.

## Wanneer gebruik je dit?

- Een update faalt met een foutcode en probeert het steeds opnieuw.
- Een computer meldt zich niet bij WSUS of krijgt geen updates.
- Een update veroorzaakt een probleem en moet worden verwijderd.

## Stap 1: kijken

Geinstalleerde updates tonen (alleen lezen).

```powershell safe
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 15 HotFixID, Description, InstalledOn
```

De status van de relevante services.

```powershell safe
Get-Service -Name wuauserv, bits, cryptsvc | Select-Object Name, Status, StartType
```

Het updatelogboek van de Windows Update-client lezen.

```powershell safe admin
Get-WinEvent -LogName 'Microsoft-Windows-WindowsUpdateClient/Operational' -MaxEvents 30 | Select-Object TimeCreated, Id, Message
```

Een leesbaar updatelog genereren. Standaard komt het bestand op het bureaublad van de gebruiker.

```powershell change admin
Get-WindowsUpdateLog
```

## Stap 2: een update verwijderen

Een specifieke update ongedaan maken. Gebruik het KB-nummer zonder de letters KB.

```cmd change admin
wusa /uninstall /kb:5001234 /quiet /norestart
```

> [!LET OP] Het getal in dit voorbeeld is verzonnen. Verwijder alleen updates als daar een reden voor is, en onthoud dat beveiligingsupdates je kwetsbaarder laten.

## Stap 3: componenten resetten

Dit is een laatste redmiddel na stap 1 en 2 en na `sfc` en `DISM`. Stop eerst de services, hernoem dan de cachemappen zodat Windows ze opnieuw opbouwt, en start de services weer.

```powershell change admin
Stop-Service -Name wuauserv, bits -Force
Rename-Item -Path 'C:\Windows\SoftwareDistribution' -NewName 'SoftwareDistribution.old'
Start-Service -Name bits, wuauserv
```

Controleer daarna of de computer weer updates zoekt. Verwijder de `.old`-map pas als alles een tijd goed werkt.

## Verwachte uitvoer

Voorbeelduitvoer van `Get-HotFix`; waarden zijn verzonnen.

```text output
HotFixID  Description Date installed
--------  ----------- --------------
KB5000001 Update      11/12/2026
```

## Veelvoorkomende fouten

- **Fout 0x80070002 of 0x800f0922.** Deze foutcodes komen vaak voor bij ontbrekende bestanden en problemen met het systeemonderhoud. Zoek de exacte code op in het logboek en op Microsoft Learn voor de oorzaak in jouw geval.
- **Hernoemen lukt niet.** De service draait nog. Stop eerst `wuauserv` en `bits`.
- **Updates komen niet van WSUS.** Controleer de GPO-instelling voor de intranetlocatie en de bereikbaarheid van de WSUS-server.
- **Schijf is vol.** Maak ruimte voor je een update opnieuw probeert.

## Controle achteraf

1. De computer zoekt en installeert updates zonder fout.
2. `Get-HotFix` toont de nieuwe update.
3. Na een herstart is er geen pending reboot meer.

## Waarschuwingen

> [!WAARSCHUWING] Verwijder SoftwareDistribution niet zonder te hernoemen, en doe niets aan de map tijdens een lopende installatie. Hernoemen houdt het terugdraaien mogelijk.

***

---
id: entra-connect-hybrid-identity-concept
title: Entra Connect en hybride identiteit: concept
category: windows-server
subcategory: Cloud en identiteit
description: Uitleg over het synchroniseren van gebruikers van lokale Active Directory naar Microsoft Entra ID, de aanmeldmethoden (hash-sync, pass-through, federatie), voorbereiding en de commando's om een synchronisatie te starten.
kind: concept
platform: Windows Server 2019/2022, Microsoft Entra ID
difficulty: gevorderd
tech: [Entra ID, Entra Connect, Active Directory, PowerShell]
tags: [entra connect, azure ad connect, aad connect, entra id, hybride identiteit, hybrid identity, password hash sync, phs, pass-through authentication, pta, federatie, ad fs, adsync, Start-ADSyncSyncCycle, Get-ADSyncScheduler, idfix, upn, immutableid, sourceanchor, hybrid join, cloud sync, directory synchronisatie, dirsync]
wp: [B1-K2-W1, P2-K1-W1, P2-K2-W1]
related: [entra-id-gebruikers-groepen-graph, entra-conditional-access-concept, intune-apparaatbeheer-concept, ad-gebruikers-groepen-powershell]
rights: Domain/Enterprise Admin voor installatie en rechten in Entra ID; voor het starten van een synchronisatie lokale beheerder op de Connect-server
status: general
source: Microsoft Learn - Microsoft Entra Connect | https://learn.microsoft.com/en-us/entra/identity/hybrid/connect/whatis-azure-ad-connect | unverified | niet live gecontroleerd
---
## Doel

In een hybride omgeving beheer je gebruikers en groepen in de lokale Active Directory en synchroniseer je ze naar Microsoft Entra ID (voorheen Azure AD), zodat gebruikers met dezelfde identiteit bij Microsoft 365 en andere clouddiensten kunnen aanmelden.

> [!VERIFIEER] Microsoft heeft productnamen en -varianten gewijzigd (Azure AD Connect, Entra Connect, Entra Cloud Sync). Controleer de actuele namen, systeemeisen en ondersteunde versies op Microsoft Learn.

## Onderdelen en keuzes

| Onderdeel | Uitleg |
| --- | --- |
| Entra Connect-server | Windows Server met de synchronisatiesoftware (niet op een domeincontroller als dat vermeden kan) |
| Entra Cloud Sync | Lichtere variant met een agent; geschikt voor eenvoudige scenario's |
| Password hash sync (PHS) | Een afgeleide van de wachtwoordhash wordt naar de cloud gesynchroniseerd; aanmelden gebeurt in de cloud |
| Pass-through authentication (PTA) | De cloud stuurt de wachtwoordcontrole naar een agent op het lokale netwerk |
| Federatie (AD FS) | Aanmelden loopt via een eigen federatieserver; meer onderhoud |
| Source of authority | Bij gesynchroniseerde gebruikers beheer je attributen lokaal; wijzigingen in de cloud worden overschreven |

## Voorbereiding

- Zorg dat de UPN-achtervoegsels in AD overeenkomen met een geverifieerd domein in de tenant. Een `.local`-achtervoegsel wordt niet gebruikt voor aanmelden in de cloud.
- Ruim problemen met attributen op voor de eerste synchronisatie (dubbele proxyadressen, ongeldige tekens). Microsoft biedt hiervoor een tool genaamd IdFix.
- Bepaal welke OU's of groepen worden gesynchroniseerd en welke niet.
- Bepaal de aanmeldmethode en wie het beheert.

## Commando's

De module `ADSync` staat op de Connect-server. Controleer het synchronisatieschema (alleen lezen).

```powershell safe admin
Get-ADSyncScheduler
```

Een delta-synchronisatie starten, bijvoorbeeld na een wijziging in AD.

```powershell change admin
Start-ADSyncSyncCycle -PolicyType Delta
```

Een volledige synchronisatie starten. Dit duurt langer en is zelden nodig, bijvoorbeeld na een wijziging in de synchronisatieregels.

```powershell change admin
Start-ADSyncSyncCycle -PolicyType Initial
```

Een gebruiker en zijn status in de cloud bekijken met Microsoft Graph PowerShell.

```powershell safe
Connect-MgGraph -Scopes 'User.Read.All'
Get-MgUser -UserId 'jan.jansen@contoso.nl' -Property DisplayName, UserPrincipalName, OnPremisesSyncEnabled, OnPremisesLastSyncDateTime | Select-Object DisplayName, UserPrincipalName, OnPremisesSyncEnabled, OnPremisesLastSyncDateTime
```

## Veelvoorkomende fouten

- **Gebruiker verschijnt niet in de cloud.** De OU zit niet in de filtering, het UPN-achtervoegsel is niet geverifieerd of er is een synchronisatiefout. Controleer de fouten in de Entra-portal en in de synchronisatiebeheerder.
- **Dubbel attribuut (proxyAddress of UPN).** Twee objecten hebben hetzelfde adres; los het in AD op.
- **Nieuw wachtwoord werkt nog niet in de cloud.** De wachtwoordsynchronisatie loopt achter of PHS is niet ingeschakeld.
- **Wijziging in de cloud verdwijnt.** Het attribuut wordt vanuit AD beheerd; wijzig het lokaal.
- **Synchronisatie gestopt.** Controleer de service, de rechten van het synchronisatieaccount en de netwerkverbinding naar de cloud.

## Controle achteraf

1. `Get-ADSyncScheduler` toont dat de synchronisatie ingeschakeld is.
2. Een testwijziging in AD is na een delta-cyclus zichtbaar in Entra ID.
3. Een testgebruiker kan zich aanmelden en past voor MFA en Conditional Access.

## Waarschuwingen

> [!LET OP] Beveilig de Entra Connect-server als een domeincontroller (tier 0). Wie die server beheert, kan identiteiten in de cloud en lokaal beinvloeden. Plan een tweede (staging) server voor herstel.

***

---
id: m365-tenant-basis-domeinen-licenties
title: Microsoft 365-tenant: domeinen, licenties en beheerrollen
category: windows-server
subcategory: Cloud en identiteit
description: De basisbegrippen van een Microsoft 365-tenant: Entra ID, domeinen, licenties, beheerrollen en MFA, met alleen-lezen controles via Microsoft Graph PowerShell.
kind: concept
platform: Microsoft 365, Microsoft Entra ID
difficulty: beginner
tech: [Microsoft 365, Entra ID, Microsoft Graph PowerShell]
tags: [microsoft 365, m365, office 365, o365, tenant, entra id, domein verifiëren, custom domain, licenties, sku, Get-MgSubscribedSku, Get-MgDomain, Set-MgUserLicense, beheerrollen, global administrator, least privilege, mfa, exchange online, sharepoint, teams, admin center, onboarding, offboarding]
wp: [B1-K1-W3, B1-K3-W1, P2-K2-W1]
related: [entra-id-gebruikers-groepen-graph, exchange-online-mailbox-beheer, entra-emergency-access-accounts, entra-conditional-access-concept]
rights: Rol Global Reader of een rol met leesrechten voor de controles; voor licenties minimaal License Administrator
status: general
source: Microsoft Learn - Microsoft 365 documentatie | https://learn.microsoft.com/en-us/microsoft-365/ | unverified | niet live gecontroleerd
---
## Doel

Een Microsoft 365-omgeving heet een tenant. Alle gebruikers, groepen, licenties en diensten (Exchange Online, SharePoint, Teams) hangen daaraan, met Microsoft Entra ID als identiteitslaag. Dit artikel geeft een overzicht en laat zien hoe je de basis controleert.

## Wanneer gebruik je dit?

- Je neemt het beheer van een tenant over en wilt weten wat er ligt.
- Je bereidt het aanmaken of beeindigen van gebruikers voor (onboarding en offboarding).
- Je controleert of licenties en beheerrollen kloppen.

## Begrippen

| Begrip | Betekenis |
| --- | --- |
| Tenant | De omgeving van een organisatie in Microsoft 365 en Entra ID |
| Domein | Een eigen domeinnaam die je in de tenant koppelt na verificatie via een DNS-record |
| Licentie | Recht om diensten te gebruiken; wordt per gebruiker of groep toegewezen |
| Beheerrol | Rol met beperkte rechten, zoals Global Administrator of User Administrator |
| MFA | Tweestapsverificatie, bij voorkeur afgedwongen met Conditional Access of beveiligingsstandaarden |

## Commando's

Verbinden met leesrechten.

```powershell safe
Connect-MgGraph -Scopes 'Organization.Read.All','Domain.Read.All'
```

Domeinen van de tenant bekijken (alleen lezen).

```powershell safe
Get-MgDomain | Select-Object Id, IsDefault, IsVerified, AuthenticationType
```

Beschikbare licenties en het aantal gebruikte en gekochte eenheden (alleen lezen).

```powershell safe
Get-MgSubscribedSku | Select-Object SkuPartNumber, ConsumedUnits, @{n='Gekocht';e={$_.PrepaidUnits.Enabled}}
```

Een licentie toewijzen aan een gebruiker. Het SkuId haal je uit de lijst hierboven; de waarde hier is een plaatshouder.

```powershell change
Connect-MgGraph -Scopes 'User.ReadWrite.All','Organization.Read.All'
Set-MgUserLicense -UserId 'jan.jansen@contoso.nl' -AddLicenses @{SkuId = '<sku-id>'} -RemoveLicenses @()
```

## Verwachte uitvoer

Voorbeelduitvoer van `Get-MgDomain`; domeinnamen zijn verzonnen.

```text output
Id                          IsDefault IsVerified AuthenticationType
--                          --------- ---------- ------------------
contoso.onmicrosoft.com         False       True Managed
contoso.nl                       True       True Managed
```

## Veelvoorkomende fouten

- **Te veel Global Administrators.** Beperk het aantal, gebruik rollen met de minste rechten en bewaar noodaccounts (break glass) apart en veilig.
- **Licentie toewijzen mislukt.** De gebruiker heeft geen gebruikslocatie ingesteld of er zijn geen vrije licenties.
- **Domein blijft niet geverifieerd.** Het DNS-record staat niet goed of is nog niet doorgevoerd.
- **Mail komt niet aan na domeinwijziging.** Controleer MX-, SPF-, DKIM- en DMARC-records.

## Controle achteraf

1. Alle domeinen die je gebruikt zijn geverifieerd.
2. Het aantal gebruikte licenties klopt met de planning.
3. Alleen de beoogde personen hebben beheerrollen en MFA staat aan.

> [!VERIFIEER] Portalnamen, rollen en cmdlet-scopes veranderen regelmatig. Controleer ze op Microsoft Learn voor je ze in een procedure vastlegt.

***

---
id: gpo-ontwerp-ou-structuur-richtlijnen
title: Group Policy ontwerpen: OU-structuur, koppeling en overerving
category: windows-server
subcategory: Group Policy
description: Ontwerpprincipes voor Group Policy: OU-structuur, welke instellingen waar horen, volgorde van toepassing (LSDOU), enforced en block inheritance, en hoe je documenteert en een back-up maakt.
kind: concept
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Group Policy, Active Directory, PowerShell, GPMC]
tags: [group policy, gpo ontwerp, ou structuur, lsdou, volgorde, overerving, inheritance, enforced, block inheritance, link order, default domain policy, default domain controllers policy, Get-GPInheritance, Backup-GPO, Get-GPOReport, New-GPLink, Set-GPLink, naamgeving, documentatie, beleid per ou, gpresult]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [gpo-beheer-powershell, gpo-troubleshooting-loopback-wmi-filters, gpo-security-filtering-delegatie, gpupdate-gpresult]
rights: Domain Admins of gedelegeerd GPO-beheer; leesrechten volstaan voor rapporten
status: general
source: Microsoft Learn - Group Policy overview | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/group-policy/group-policy-overview | unverified | niet live gecontroleerd
---
## Doel

Goed ontworpen Group Policy is voorspelbaar: je weet waar een instelling vandaan komt en wat een wijziging raakt. Slecht ontworpen beleid wordt een onoverzichtelijke verzameling die niemand durft te wijzigen.

## Volgorde van toepassing

Beleid wordt in deze volgorde toegepast: lokaal beleid, site, domein, daarna OU (van boven naar beneden). Het laatst toegepaste beleid wint bij een conflict. Dit heet LSDOU. Binnen een koppeling bepaalt de volgorde (link order) welke GPO wint: de laagste volgorde heeft de hoogste prioriteit.

## Ontwerpprincipes

- **Structuur volgt beheer, niet het organigram.** Maak OU's op basis van wat je anders wilt instellen: servers, werkplekken, gebruikers, beheeraccounts.
- **Eenvoudig houden.** Liever een paar duidelijke GPO's dan veel kleine met overlap.
- **Een doel per GPO.** Bijvoorbeeld een GPO voor Windows Update-instellingen, een voor BitLocker, een voor de browser.
- **Naamgeving.** Gebruik een vast schema, bijvoorbeeld `C-Werkplek-Updates` voor computerinstellingen en `U-Gebruiker-Mapkoppelingen` voor gebruikersinstellingen.
- **Default Domain Policy en Default Domain Controllers Policy.** Beperk wijzigingen daarin tot wat echt bij het domein hoort, zoals het wachtwoordbeleid; zet overige instellingen in eigen GPO's.
- **Ongebruikte kant uitschakelen.** Schakel in een GPO die alleen computerinstellingen bevat de gebruikerskant uit; dat versnelt het verwerken.
- **Enforced en Block Inheritance.** Gebruik ze spaarzaam; ze maken problemen moeilijk te volgen.
- **Test eerst.** Koppel nieuwe beleid aan een testOU en een testgroep voor je het breed uitrolt.

## Commando's

De overerving en de toegepaste GPO's op een OU bekijken (alleen lezen).

```powershell safe
Get-GPInheritance -Target 'OU=Werkplekken,DC=contoso,DC=local'
```

Een HTML-rapport van alle GPO's maken voor documentatie (alleen lezen, schrijft een bestand).

```powershell safe
Get-GPOReport -All -ReportType Html -Path 'C:\Temp\alle-gpos.html'
```

Een back-up van alle GPO's maken, voor je iets wijzigt.

```powershell change admin
New-Item -Path 'D:\GPOBackup' -ItemType Directory -Force | Out-Null
Backup-GPO -All -Path 'D:\GPOBackup'
```

Een nieuwe GPO maken en aan een OU koppelen.

```powershell change admin
New-GPO -Name 'C-Werkplek-Updates' | New-GPLink -Target 'OU=Werkplekken,DC=contoso,DC=local'
```

De koppelvolgorde aanpassen.

```powershell change admin
Set-GPLink -Name 'C-Werkplek-Updates' -Target 'OU=Werkplekken,DC=contoso,DC=local' -Order 1
```

## Verwachte uitvoer

Voorbeelduitvoer van `Get-GPInheritance`; namen zijn verzonnen.

```text output
Name                  : Werkplekken
ContainerType         : OU
Path                  : OU=Werkplekken,DC=contoso,DC=local
GpoInheritanceBlocked : No
GpoLinks              : {C-Werkplek-Updates}
InheritedGpoLinks     : {Default Domain Policy}
```

## Veelvoorkomende fouten

- **Beleid werkt niet op de gewenste computers.** De GPO is aan de verkeerde OU gekoppeld of de computers staan in een andere OU. Controleer met `gpresult /r` op de computer.
- **Gebruikersinstelling in een GPO op een computer-OU.** Zonder loopback worden gebruikersinstellingen niet toegepast als de gebruiker niet in die OU staat. Zie het artikel over loopback.
- **Conflict tussen twee GPO's.** Controleer de volgorde en Enforced. Het rapport van `gpresult` laat zien welke GPO won.
- **Niet gedocumenteerd.** Niemand weet waarom een GPO bestaat. Leg doel, eigenaar en datum vast in de beschrijving.

## Controle achteraf

1. `gpupdate /force` en `gpresult /r` op een testcomputer tonen de GPO onder toegepast beleid.
2. Het gewenste effect is zichtbaar op de testcomputer en niet op computers buiten de OU.
3. Back-up en documentatie zijn bijgewerkt.

## Waarschuwingen

> [!LET OP] Wijzig een bestaande GPO die al in productie is niet zonder back-up en een testrun. Een foutieve instelling kan in een uur honderden computers raken.

***

---
id: gpo-security-filtering-delegatie
title: GPO security filtering en delegatie instellen
category: windows-server
subcategory: Group Policy
description: Beperken op welke gebruikers of computers een GPO wordt toegepast met security filtering, de leesrechten die daarbij nodig blijven, en het delegeren van GPO-beheer.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Group Policy, PowerShell, Active Directory]
tags: [security filtering, gpo filteren, Set-GPPermission, Get-GPPermission, GpoApply, GpoRead, GpoEdit, authenticated users, domain computers, delegatie, delegation, gpo beheer delegeren, ms16-072, gpo wordt niet toegepast, groep filter, gpmc scope, apply group policy, read permission]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [gpo-ontwerp-ou-structuur-richtlijnen, gpo-troubleshooting-loopback-wmi-filters, gpo-beheer-powershell, gpupdate-gpresult]
rights: Domain Admins of gedelegeerd recht om rechten op de GPO te wijzigen
status: general
source: Microsoft Learn - Group Policy documentatie | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/group-policy/group-policy-overview | unverified | niet live gecontroleerd
---
## Doel

Standaard past een GPO zich toe op alle objecten waar hij voor geldt: Authenticated Users heeft de rechten Read en Apply group policy. Met security filtering beperk je dat tot een eigen groep, zodat een beleid alleen voor bepaalde gebruikers of computers geldt.

## Wanneer gebruik je dit?

- Een GPO mag alleen voor een pilotgroep gelden.
- Een beleid is bedoeld voor een groep binnen een OU die verder wel andere GPO's krijgt.
- Je wilt een beheerder rechten geven om een GPO te bewerken zonder Domain Admin te zijn.

## Belangrijk: leesrecht behouden

Wil je dat alleen een eigen groep de GPO toepast, verwijder dan het recht Apply voor Authenticated Users, maar laat het recht Read staan. Computers lezen het beleid met hun computeraccount; zonder leesrecht voor Authenticated Users of Domain Computers worden GPO's niet meer toegepast. Dit staat bekend sinds beveiligingsupdate MS16-072.

> [!LET OP] Verwijder Authenticated Users nooit volledig uit de rechten van een GPO. Zet het recht op Read (GpoRead) in plaats van alles te verwijderen.

## Commando's

De rechten op een GPO bekijken (alleen lezen).

```powershell safe
Get-GPPermission -Name 'U-Pilot-Instellingen' -All | Select-Object Trustee, Permission
```

De pilotgroep het recht geven om de GPO toe te passen.

```powershell change admin
Set-GPPermission -Name 'U-Pilot-Instellingen' -TargetName 'GG-Pilotgebruikers' -TargetType Group -PermissionLevel GpoApply
```

Authenticated Users terugbrengen naar alleen lezen.

```powershell change admin
Set-GPPermission -Name 'U-Pilot-Instellingen' -TargetName 'Authenticated Users' -TargetType Group -PermissionLevel GpoRead -Replace
```

Een groep toestaan de GPO te bewerken (delegatie).

```powershell change admin
Set-GPPermission -Name 'U-Pilot-Instellingen' -TargetName 'GG-GPO-Beheer' -TargetType Group -PermissionLevel GpoEdit
```

Een bepaalde groep uitsluiten door expliciet Apply te weigeren is mogelijk in de console (tabblad Delegation, Advanced). Gebruik dat zeer terughoudend.

## Verwachte uitvoer

Voorbeelduitvoer van `Get-GPPermission`; namen zijn verzonnen.

```text output
Trustee               Permission
-------               ----------
GG-Pilotgebruikers    GpoApply
Authenticated Users   GpoRead
Domain Admins         GpoEditDeleteModifySecurity
```

## Veelvoorkomende fouten

- **GPO wordt niet meer toegepast voor niemand.** Authenticated Users heeft geen leesrecht meer. Zet GpoRead terug.
- **Gebruiker in de pilotgroep krijgt de GPO niet.** Een token wordt pas bijgewerkt na afmelden en opnieuw aanmelden (of herstart voor computers). Controleer ook of de gebruikers in de groep zitten waar de GPO een gebruikersdeel heeft, en computers in de groep waar het computerdeel is.
- **Gebruikers- en computerdeel door elkaar.** Een gebruikersgroep filtert alleen de gebruikersinstellingen als de GPO op de gebruikers werkt.
- **Beheerder kan GPO niet bewerken.** Hij heeft geen GpoEdit en ook geen recht om de GPO aan een OU te koppelen. Dat zijn aparte rechten.

## Controle achteraf

1. Op een computer van een groepslid: `gpresult /r` toont de GPO onder toegepast beleid.
2. Op een computer of gebruiker buiten de groep staat de GPO bij niet toegepast (filtering).
3. Een systeemlogboek vermeldt geen toegangsfouten bij het ophalen van de GPO.

***

---
id: server-migratie-checklist
title: Server migreren of vervangen: checklist
category: windows-server
subcategory: Migratie
description: Een praktische checklist om een Windows-server te vervangen of te migreren naar een nieuwe versie of nieuwe hardware, van inventarisatie en back-up tot cutover, controle en uitfasering.
kind: procedure
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [Windows Server, PowerShell, Robocopy]
tags: [migratie, server migreren, server vervangen, in-place upgrade, side-by-side, cutover, checklist, inventarisatie, uitfaseren, decommissioning, robocopy, bestandsserver migratie, dns alias, cname, rollback, afhankelijkheden, windows server upgrade, nieuwe server]
wp: [B1-K2-W1, B1-K3-W2, P2-K1-W1]
related: [windows-server-rollen-installeren, fileserver-agdlp-smbshare, robocopy-bestanden-kopieren, windows-server-backup-wbadmin, backup-testen-hersteltest-draaiboek]
rights: Beheerder op oude en nieuwe server; aanpassingen in DNS en AD kunnen extra rechten vragen
status: general
source: Microsoft Learn - Windows Server Migration documentatie | https://learn.microsoft.com/en-us/windows-server/get-started/migrate-roles-and-features | unverified | niet live gecontroleerd
---
## Doel

Een migratie is een project, geen enkele handeling. Deze checklist helpt je niets te vergeten. Je kiest meestal tussen een side-by-side migratie (nieuwe server bouwen, gegevens en rollen overzetten) of een in-place upgrade. Voor productie is side-by-side meestal veiliger omdat je het oude systeem als terugvaloptie behoudt.

## Fase 1: inventarisatie

1. Welke rollen, features, shares, geplande taken en services draaien er? Wie is eigenaar?
2. Welke systemen, scripts en gebruikers verwijzen naar de servernaam of het IP-adres?
3. Welke applicaties, licenties en certificaten zijn gekoppeld aan de server?
4. Hoe groot zijn de gegevens en wat is het toegestane onderhoudsvenster?

```powershell safe
Get-WindowsFeature | Where-Object Installed | Select-Object Name, DisplayName
Get-SmbShare | Select-Object Name, Path, Description
Get-ScheduledTask | Where-Object State -ne 'Disabled' | Select-Object TaskPath, TaskName
Get-Service | Where-Object { $_.StartType -eq 'Automatic' } | Select-Object Name, Status
Get-NetIPConfiguration | Select-Object InterfaceAlias, IPv4Address, DNSServer
```

## Fase 2: voorbereiding

1. Maak een volledige back-up en test het terugzetten (zie het artikel over back-ups).
2. Bouw de nieuwe server: patches, rollen, beveiliging, monitoring, back-up, antivirus/EDR.
3. Verlaag de TTL van relevante DNS-records ruim voor de cutover, zodat het omzetten snel doorwerkt.
4. Spreek een terugvalplan af met een duidelijk beslismoment.

## Fase 3: gegevens overzetten

Bestanden kopieren met behoud van rechten. Pas paden aan. De eerste run kan vooraf draaien; de laatste run draai je in het onderhoudsvenster.

```cmd change admin
robocopy \\SRV-OUD\Data D:\Data /E /COPYALL /DCOPY:DAT /R:1 /W:1 /LOG:C:\Temp\migratie.log /TEE
```

> [!GEVAAR] Gebruik `/MIR` alleen als je zeker bent van bron en doel. De optie verwijdert bestanden in het doel die niet in de bron staan; met de bron en doel omgedraaid wis je de gegevens.

Shares, rechten en instellingen overzetten en vergelijken.

```powershell safe
Get-SmbShareAccess -Name 'Data'
```

## Fase 4: cutover

1. Zet de oude server in alleen-lezen of stop de schrijvende diensten, zodat er geen nieuwe wijzigingen bijkomen.
2. Draai de laatste kopie en controleer rechten, shares en services.
3. Laat een DNS-alias (CNAME) of de servernaam naar de nieuwe server wijzen.
4. Laat een aantal gebruikers testen en controleer de logboeken.

## Fase 5: controle en uitfasering

1. Controleer na een week of er nog verkeer naar de oude server gaat (logboeken, firewall, DNS).
2. Houd de oude server een afgesproken periode uitgeschakeld, niet meteen verwijderd.
3. Verwijder de server uit monitoring, back-up, DNS, AD en licentieadministratie.
4. Wis schijven veilig volgens beleid en werk de documentatie bij.

## Veelvoorkomende fouten

- **Vergeten afhankelijkheden.** Een script of applicatie gebruikt het oude IP-adres. Zoek in configuraties en bekijk het verkeer.
- **Rechten niet meegenomen.** Gebruik `/COPYALL` met `robocopy` of kopieer ACL's mee; controleer na afloop.
- **Certificaten en licenties gebonden aan de oude server.** Vraag ze van tevoren opnieuw aan.
- **Geen terugvalplan.** Houd de oude server bruikbaar tot je zeker weet dat alles werkt.

## Controle achteraf

1. Gebruikers werken zonder nieuwe meldingen op de nieuwe server.
2. Back-up en monitoring van de nieuwe server draaien en een hersteltest is gelukt.
3. De oude server is volgens plan uitgefaseerd en de documentatie is bijgewerkt.

***

---
id: ad-extra-domeincontroller-toevoegen
title: Een extra domeincontroller toevoegen aan een bestaand domein
category: windows-server
subcategory: Active Directory
description: Een tweede domeincontroller met DNS installeren en promoveren met PowerShell, de voorbereiding en de controles daarna.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Active Directory, PowerShell, DNS]
tags: [domeincontroller toevoegen, tweede domeincontroller, additional domain controller, Install-ADDSDomainController, Install-WindowsFeature, AD-Domain-Services, promoveren, dcpromo, redundantie, global catalog, dsrm, directory services restore mode, safemodeadministratorpassword, replica dc, ad ds]
wp: [B1-K2-W1, P2-K1-W1]
related: [ad-ds-forest-installeren, ad-replicatie-repadmin-dcdiag, ad-sites-and-services-subnetten, ad-gezondheidscheck-procedure, ad-fsmo-rollen-netdom-ntdsutil]
rights: Lid van Domain Admins (en Enterprise Admins bij een nieuw domein of schema-uitbreiding), lokale beheerder op de nieuwe server
status: general
source: Microsoft Learn - Install-ADDSDomainController | https://learn.microsoft.com/en-us/powershell/module/addsdeployment/install-addsdomaincontroller | unverified | niet live gecontroleerd
---
## Doel

Een domein met een enkele domeincontroller is kwetsbaar: als die uitvalt kunnen gebruikers niet aanmelden. Met minstens twee domeincontrollers houd je het domein beschikbaar en verdeel je de belasting.

## Voorbereiding

1. Installeer Windows Server, patch hem en geef hem een vast IP-adres.
2. Stel de DNS-server van de nieuwe server in op een bestaande domeincontroller met DNS (niet op zichzelf, nog niet).
3. Controleer dat de tijd klopt en dat de naam in DNS wordt opgelost.
4. Controleer de gezondheid van het bestaande domein voor je begint (zie het artikel over de AD-gezondheidscheck).
5. Bepaal de site (zie het artikel over AD-sites en subnetten) en of de server een Global Catalog wordt.

## Commando's

De rol installeren.

```powershell change admin
Install-WindowsFeature -Name AD-Domain-Services -IncludeManagementTools
```

Voorwaarden testen zonder te installeren.

```powershell safe admin
Test-ADDSDomainControllerInstallation -DomainName 'contoso.local' -InstallDns -Credential (Get-Credential)
```

De server promoveren. Je wordt om het DSRM-wachtwoord gevraagd; de server herstart zelf.

```powershell change admin
Install-ADDSDomainController -DomainName 'contoso.local' -InstallDns -SiteName 'Default-First-Site-Name' -Credential (Get-Credential) -SafeModeAdministratorPassword (Read-Host -AsSecureString 'DSRM-wachtwoord')
```

Na de herstart: de domeincontrollers en replicatie controleren.

```powershell safe
Get-ADDomainController -Filter * | Select-Object Name, Site, IsGlobalCatalog
```

```cmd safe
repadmin /replsummary
dcdiag /v
```

## Verwachte uitvoer

Voorbeelduitvoer van `Get-ADDomainController`.

```text output
Name  Site                    IsGlobalCatalog
----  ----                    ---------------
DC01  Default-First-Site-Name            True
DC02  Default-First-Site-Name            True
```

## Veelvoorkomende fouten

- **Promotie mislukt door DNS.** De server vindt de domeincontroller niet. Controleer de DNS-instellingen van de nieuwe server en of het domein te bereiken is.
- **Onvoldoende rechten.** Het account is geen Domain Admin.
- **Tijdverschil.** Kerberos weigert bij een groot verschil. Stel de tijd gelijk.
- **Na promotie verwijst de DNS-instelling nog naar de oude DC.** Pas de DNS-instellingen aan zodat de server naar zichzelf en een andere DC verwijst volgens je ontwerp, en werk de DHCP-opties bij.
- **Vergeten DSRM-wachtwoord.** Noteer het veilig in een wachtwoordkluis.

## Controle achteraf

1. `Get-ADDomainController -Filter *` toont de nieuwe DC.
2. `repadmin /replsummary` toont geen fouten.
3. `dcdiag` slaagt voor de kerntests; SYSVOL en NETLOGON zijn gedeeld.
4. Clients en DHCP verwijzen naar de nieuwe DC voor DNS.

## Waarschuwingen

> [!LET OP] Plaats de DC niet op een computer met andere zware rollen en houd hem bijgewerkt. Een DC is onderdeel van het beveiligingsfundament van het hele domein.

***

---
id: ad-domeincontroller-verwijderen-demoten
title: Een domeincontroller netjes verwijderen (demoten) en metadata opruimen
category: windows-server
subcategory: Active Directory
description: Een domeincontroller correct uit het domein halen met Uninstall-ADDSDomainController, de voorbereiding (FSMO, DNS, DHCP) en wat je doet als de server niet meer bestaat.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Active Directory, PowerShell, DNS]
tags: [domeincontroller verwijderen, demoten, demote, Uninstall-ADDSDomainController, metadata cleanup, ntdsutil, oude dc opruimen, dode domeincontroller, fsmo verplaatsen, uitfaseren dc, Uninstall-WindowsFeature, orphaned dc, stale dc, dns records opruimen, sites and services]
wp: [B1-K2-W1, P2-K1-W1]
related: [ad-fsmo-rollen-netdom-ntdsutil, ad-extra-domeincontroller-toevoegen, ad-replicatie-repadmin-dcdiag, ad-gezondheidscheck-procedure, dhcp-scope-beheren]
rights: Domain Admins (en Enterprise Admins bij het laatste DC van een domein); lokale beheerder op de te verwijderen DC
status: unverified
source: Microsoft Learn - Uninstall-ADDSDomainController | https://learn.microsoft.com/en-us/powershell/module/addsdeployment/uninstall-addsdomaincontroller | unverified | niet live gecontroleerd
---
## Doel

Een domeincontroller die je niet meer gebruikt, haal je in een vaste volgorde weg zodat AD geen verwijzingen naar een niet-bestaande server overhoudt. Dit artikel beschrijft de normale route (demoten) en kort wat je bij een niet meer bereikbare server doet.

> [!VERIFIEER] Controleer de exacte parameters van `Uninstall-ADDSDomainController` en de stappen voor metadata cleanup op Microsoft Learn voor je dit in productie uitvoert.

## Voorbereiding

1. Controleer de gezondheid van het domein en de replicatie.
2. Controleer welke FSMO-rollen de server heeft en verplaats ze naar een andere DC (zie het artikel over FSMO).
3. Controleer of de server Global Catalog is en dat er voldoende andere GC's zijn.
4. Pas DNS-instellingen van servers en DHCP-opties aan zodat niets meer naar deze DC verwijst.
5. Controleer of andere diensten (zoals CA, NPS of DHCP) op de server draaien en verplaats ze eerst.

```cmd safe
netdom query fsmo
```

```powershell safe
Get-ADDomainController -Filter * | Select-Object Name, IsGlobalCatalog, Site
```

## Commando's: normale demotie

De server uit het domein halen. Het wordt gevraagd om een lokaal beheerderswachtwoord voor het daarna.

```powershell danger admin
Uninstall-ADDSDomainController -DemoteOperationMasterRole -Credential (Get-Credential) -LocalAdministratorPassword (Read-Host -AsSecureString 'Lokaal beheerderswachtwoord')
```

Daarna de rol verwijderen.

```powershell change admin
Uninstall-WindowsFeature -Name AD-Domain-Services -IncludeManagementTools
```

## Als de server niet meer bestaat

Bij een gecrashte of gewiste server verwijder je het computerobject uit de container Domain Controllers (in Active Directory Users and Computers of in Sites and Services). Moderne beheertools ruimen daarbij de metadata op. Bevat de server een FSMO-rol, dan moet je die eerst naar een andere DC seizen. Dat is een stap met risico; lees het FSMO-artikel.

Daarna handmatig opruimen:

1. De DNS-records van de server (A, NS en SRV-records) verwijderen.
2. Het serverobject in Active Directory Sites and Services verwijderen als het blijft staan.
3. De replicatiestatus controleren.

```cmd safe
repadmin /replsummary
dcdiag /test:dns
```

## Veelvoorkomende fouten

- **Demotie weigert door een FSMO-rol of Global Catalog.** Verplaats eerst de rollen.
- **Oude DC blijft in lijsten staan.** Metadata is niet opgeruimd; verwijder het computerobject in AD en het serverobject in Sites and Services.
- **Clients zoeken nog naar de oude DC.** Controleer DNS en DHCP.
- **Replicatiefouten naar een niet-bestaande partner.** Verwijder de verwijzing via de metadata-opruiming.

## Controle achteraf

1. `Get-ADDomainController -Filter *` toont de server niet meer.
2. `repadmin /replsummary` en `dcdiag` tonen geen fouten naar de oude DC.
3. DNS bevat geen records meer van de oude DC.

## Waarschuwingen

> [!GEVAAR] Seize een FSMO-rol alleen als de oorspronkelijke houder nooit meer terugkomt. Laat een server die zijn rol heeft verloren nooit weer in het domein verschijnen zonder hem eerst opnieuw te installeren.

***

---
id: rsat-installeren-windows-server
title: RSAT installeren op Windows 10/11 en Windows Server
category: windows-server
subcategory: Beheer op afstand
description: De Remote Server Administration Tools (RSAT) installeren als optionele functie op een beheerwerkplek of als Windows-functie op een server, zodat je AD, DNS, DHCP en GPO op afstand beheert.
kind: procedure
platform: Windows 10/11, Windows Server 2019/2022
difficulty: beginner
tech: [RSAT, PowerShell, Active Directory]
tags: [rsat, remote server administration tools, beheertools, active directory module, ActiveDirectory module, Add-WindowsCapability, Get-WindowsCapability, features on demand, FoD, dsa.msc, gpmc, beheerwerkplek, admin workstation, install rsat, rsat installeren, 0x800f0954, Install-WindowsFeature, RSAT-AD-PowerShell]
wp: [B1-K2-W1, B1-K2-W2, B1-K1-W3]
related: [windows-server-rollen-installeren, ad-gebruikers-groepen-powershell, gpo-beheer-powershell, powershell-remoting-invoke-command]
rights: Lokale beheerder op de werkplek of server waarop je de tools installeert
status: general
source: Microsoft Learn - Remote Server Administration Tools (RSAT) | https://learn.microsoft.com/en-us/windows-server/remote/remote-server-administration-tools | unverified | niet live gecontroleerd
---
## Doel

Met RSAT beheer je servers vanaf je eigen werkplek, zonder dat je op een domeincontroller hoeft in te loggen. Op Windows 10/11 zijn de tools optionele onderdelen (Features on Demand). Op Windows Server zijn het gewone Windows-functies.

## Wanneer gebruik je dit?

- Je wilt Active Directory Users and Computers, de DNS-console of de GPMC op je beheerlaptop.
- Je mist de cmdlets `Get-ADUser` of `Get-GPO` omdat de module niet is geinstalleerd.
- Je bouwt een beheerwerkplek (admin workstation) zodat beheer niet op domeincontrollers zelf gebeurt.

## Voorbereiding

- Een werkplek met Windows 10 (1809 of nieuwer) of Windows 11, in Pro, Enterprise of Education.
- Internettoegang tot Windows Update, of een bron voor Features on Demand. Staat de computer achter een WSUS, dan kan de installatie falen (zie veelvoorkomende fouten).
- Werk met een apart beheeraccount en geef alleen de rechten die nodig zijn.

## Commando's

Beschikbare RSAT-onderdelen en hun status bekijken (alleen lezen).

```powershell safe
Get-WindowsCapability -Online -Name 'Rsat*' | Select-Object Name, State
```

De Active Directory-tools en de Group Policy-beheertools installeren.

```powershell change admin
Add-WindowsCapability -Online -Name 'Rsat.ActiveDirectory.DS-LDS.Tools~~~~0.0.1.0'
Add-WindowsCapability -Online -Name 'Rsat.GroupPolicy.Management.Tools~~~~0.0.1.0'
```

Ook DNS-, DHCP- en certificaattools erbij nemen.

```powershell change admin
Add-WindowsCapability -Online -Name 'Rsat.Dns.Tools~~~~0.0.1.0'
Add-WindowsCapability -Online -Name 'Rsat.DHCP.Tools~~~~0.0.1.0'
Add-WindowsCapability -Online -Name 'Rsat.CertificateServices.Tools~~~~0.0.1.0'
```

Op een Windows Server installeer je de AD-tools als functie.

```powershell change admin
Install-WindowsFeature -Name RSAT-AD-Tools -IncludeAllSubFeature
```

Controleren dat de module beschikbaar is.

```powershell safe
Get-Module -ListAvailable ActiveDirectory, GroupPolicy | Select-Object Name, Version
```

## Verwachte uitvoer

Voorbeelduitvoer van `Get-WindowsCapability`; de lijst en de versienummers verschillen per Windows-versie.

```text output
Name                                           State
----                                           -----
Rsat.ActiveDirectory.DS-LDS.Tools~~~~0.0.1.0   Installed
Rsat.Dns.Tools~~~~0.0.1.0                      NotPresent
```

## Veelvoorkomende fouten

- **Fout 0x800f0954 bij installeren.** Komt vaak voor als de computer Features on Demand niet rechtstreeks bij Microsoft mag ophalen, bijvoorbeeld door een WSUS-beleid. Sta tijdelijk toe dat de computer direct bij Windows Update downloadt, of gebruik een lokale bron voor Features on Demand.
- **`Get-ADUser` is niet herkend.** De module is niet geinstalleerd, of je PowerShell-sessie is van voor de installatie. Start een nieuwe sessie.
- **Tools werken maar tonen geen gegevens.** Je account heeft geen rechten in het domein, of de computer vindt de domeincontroller niet (controleer de DNS-instellingen).
- **Na een grote Windows-upgrade zijn de tools weg.** Controleer met `Get-WindowsCapability` en installeer ze opnieuw.

## Controle achteraf

1. `Get-Module -ListAvailable ActiveDirectory` toont de module.
2. `Get-ADDomain` geeft het domein terug (vanaf een domeinlid).
3. `dsa.msc` en `gpmc.msc` starten.

## Waarschuwingen

> [!LET OP] Beheer je domein vanaf een beveiligde beheerwerkplek, niet vanaf een computer waarop je ook mail en web gebruikt met een beheeraccount.

***

---
id: sysprep-generaliseren-windows
title: Sysprep gebruiken om Windows te generaliseren
category: windows
subcategory: Deployment
description: Een Windows-installatie voorbereiden als basis-image met sysprep (generalize, OOBE), de belangrijkste opties, logbestanden en de bekende valkuilen.
kind: procedure
platform: Windows 10/11, Windows Server 2019/2022
difficulty: gevorderd
tech: [Sysprep, Windows, Deployment]
tags: [sysprep, generalize, generaliseren, oobe, audit mode, auditmodus, image, golden image, master image, sjabloon, template, unattend.xml, antwoordbestand, setupact.log, setuperr.log, sid, computer sid, klonen, vm template, deployment, sysprep mislukt]
wp: [B1-K1-W3, B1-K2-W1]
related: [vm-template-sysprep-cloud-init, dism-image-capture-apply-basis, wds-mdt-deployment-concept, windows-activering-diagnose]
rights: Lokale beheerder; sysprep draait op de machine die je voorbereidt
status: general
source: Microsoft Learn - Sysprep (Generalize) a Windows installation | https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/sysprep--generalize--a-windows-installation | unverified | niet live gecontroleerd
---
## Doel

Sysprep haalt computerspecifieke gegevens uit een Windows-installatie (zoals de computer-SID en hardwaregegevens), zodat je de installatie als basis voor meerdere computers of virtuele machines kunt gebruiken. Bij de eerste start doorloopt Windows de Out-Of-Box Experience (OOBE) of een antwoordbestand.

## Wanneer gebruik je dit?

- Je maakt een VM-sjabloon of image dat je meermaals uitrolt.
- Je legt een gestandaardiseerde installatie vast met DISM voor uitrol met WDS of MDT.
- Je kloont een VM en wilt dat elke kloon een eigen identiteit krijgt.

> [!WAARSCHUWING] Sysprep is niet bedoeld voor een computer die al in productie draait of aan het domein hangt. Gebruik het op een schone referentiecomputer die je daarna niet meer als gewone werkplek gebruikt.

## Voorbereiding

- Maak eerst een checkpoint of snapshot van de referentie-VM, zodat je terug kunt als het misgaat.
- Installeer alleen de software en updates die in het image horen. Neem de computer niet op in het domein.
- Een lopende Windows Update-installatie of een pending reboot kan sysprep laten falen. Herstart en probeer opnieuw.

## Commando's

Sysprep starten met generaliseren, OOBE en afsluiten.

```cmd danger admin
C:\Windows\System32\Sysprep\sysprep.exe /generalize /oobe /shutdown
```

Variant met een antwoordbestand voor een geautomatiseerde eerste start.

```cmd danger admin
C:\Windows\System32\Sysprep\sysprep.exe /generalize /oobe /shutdown /unattend:C:\Temp\unattend.xml
```

Logbestanden bekijken bij een fout (alleen lezen).

```powershell safe
Get-Content 'C:\Windows\System32\Sysprep\Panther\setuperr.log' -Tail 30
```

## Parameters

| Schakelaar | Wat het doet |
| --- | --- |
| `/generalize` | Verwijdert systeemspecifieke gegevens |
| `/oobe` | Start na het opstarten de OOBE |
| `/audit` | Start in auditmodus, om nog software toe te voegen |
| `/shutdown` | Sluit de computer af na afloop |
| `/reboot` | Herstart de computer na afloop |
| `/quiet` | Onderdrukt dialoogvensters |
| `/unattend:bestand` | Gebruikt een antwoordbestand |

## Veelvoorkomende fouten

- **Sysprep meldt dat het niet kan voltooien.** Bekijk `setuperr.log` en `setupact.log` in de map `C:\Windows\System32\Sysprep\Panther`. Daar staat de reden.
- **Fout door Store-apps.** Een app die voor een gebruiker is geinstalleerd maar niet voor alle gebruikers kan generaliseren blokkeren. De logbestanden noemen dan het pakket.
- **Sysprep op een domeinlid.** Neem de computer vooraf uit het domein.
- **Het aantal keer dat je mag generaliseren is beperkt.** Maak daarom altijd een kopie van het basisimage voor je sysprep draait.

> [!VERIFIEER] Controleer de actuele beperkingen (zoals het aantal toegestane generalize-rondes en Store-apps) op Microsoft Learn voor jouw Windows-versie.

## Controle achteraf

1. De computer sluit zelf af na `/shutdown`.
2. Leg het image vast (snapshot, template of DISM).
3. Start de uitgerolde kopie en controleer dat de OOBE of het antwoordbestand wordt doorlopen en dat de computer een eigen naam en SID krijgt.

## Waarschuwingen

> [!GEVAAR] Start de referentiecomputer na sysprep niet nog een keer op in Windows als je het image nog wilt vastleggen. Je verliest dan de gegeneraliseerde staat en moet opnieuw beginnen.

***

---
id: dism-image-capture-apply-basis
title: DISM: Windows-image (WIM) vastleggen en toepassen
category: windows
subcategory: Deployment
description: De veilige basisstappen met DISM om een WIM-image te bekijken, vast te leggen, te mounten en toe te passen, met de risico's voor de doelschijf.
kind: procedure
platform: Windows 10/11, Windows Server 2019/2022, WinPE
difficulty: gevorderd
tech: [DISM, WIM, WinPE, CMD]
tags: [dism, wim, install.wim, image vastleggen, capture-image, apply-image, mount-image, unmount-image, get-wiminfo, bcdboot, winpe, deployment, image maken, image terugzetten, windows image, offline image, cleanup-wim]
wp: [B1-K1-W3, B1-K2-W1]
related: [sysprep-generaliseren-windows, sfc-dism-systeembestanden-herstellen, wds-mdt-deployment-concept, windows-diskpart-schijfbeheer]
rights: Lokale beheerder; image vastleggen en toepassen doe je meestal vanuit WinPE
status: unverified
source: Microsoft Learn - DISM Image Management Command-Line Options | https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/dism-image-management-command-line-options-s14 | unverified | niet live gecontroleerd
---
## Doel

DISM (Deployment Image Servicing and Management) werkt met WIM-bestanden, de containers waarin Windows-images zitten. Dit artikel beperkt zich tot de basis: inhoud bekijken, een image vastleggen van een gegeneraliseerde installatie, een image mounten en een image naar een schijf toepassen.

> [!VERIFIEER] Controleer de exacte syntaxis en opties voor jouw Windows- of ADK-versie op Microsoft Learn voor je dit in productie gebruikt. Dit artikel noemt alleen de basisvormen.

## Wanneer gebruik je dit?

- Je wilt zien welke edities in een `install.wim` zitten.
- Je legt een gegeneraliseerde referentie-installatie vast als eigen image.
- Je zet een image terug op een testcomputer of VM.

## Voorbereiding

- Voor vastleggen en toepassen start je de computer vanaf WinPE (Windows Preinstallation Environment), zodat de systeemschijf niet in gebruik is.
- Het image dat je vastlegt moet gegeneraliseerd zijn met sysprep (zie het artikel over sysprep).
- Zorg voor een opslaglocatie met voldoende ruimte, bijvoorbeeld een aparte schijf of netwerkshare.
- Controleer met `diskpart` en `list volume` welke schijfletter bij welke schijf hoort. In WinPE verschillen de letters vaak van wat je in Windows ziet.

## Commando's

Edities en indexen in een image bekijken (alleen lezen).

```cmd safe admin
dism /Get-WimInfo /WimFile:D:\Images\install.wim
```

Een gegeneraliseerde installatie vastleggen vanuit WinPE. Hier is `C:` de te vangen partitie en `D:` de opslagschijf; pas dit aan.

```cmd change admin
dism /Capture-Image /ImageFile:D:\Images\basis.wim /CaptureDir:C:\ /Name:"Windows basisimage"
```

Een image mounten om bestanden te bekijken of offline te wijzigen.

```cmd change admin
mkdir C:\Mount
dism /Mount-Image /ImageFile:D:\Images\basis.wim /Index:1 /MountDir:C:\Mount
```

Het image weer ontkoppelen. Met `/Discard` gooi je wijzigingen weg, met `/Commit` sla je ze op.

```cmd change admin
dism /Unmount-Image /MountDir:C:\Mount /Discard
```

Een image toepassen op een voorbereide schijf. Dit overschrijft de inhoud van de doelpartitie.

```cmd danger admin
dism /Apply-Image /ImageFile:D:\Images\basis.wim /Index:1 /ApplyDir:W:\
```

Opstartbestanden aanmaken na het toepassen. Hier is `S:` de systeempartitie en `W:` de Windows-partitie.

```cmd change admin
bcdboot W:\Windows /s S:
```

Een achtergebleven of vastgelopen mount opruimen.

```cmd change admin
dism /Cleanup-Wim
```

## Verwachte uitvoer

Voorbeelduitvoer van `/Get-WimInfo`; waarden verschillen per image.

```text output
Details for image : D:\Images\install.wim

Index : 1
Name : Windows 11 Pro
Description : Windows 11 Pro
```

## Veelvoorkomende fouten

- **Verkeerde schijfletter bij `/ApplyDir`.** Het image komt op de verkeerde partitie en overschrijft die. Controleer de letters altijd eerst met `diskpart`.
- **Image start niet na toepassen.** De opstartbestanden ontbreken. Voer `bcdboot` uit en controleer dat de partitie-indeling (UEFI/GPT of BIOS/MBR) bij het image past.
- **Mount mislukt of blijft hangen.** Een eerdere mount is niet netjes afgesloten. Gebruik `dism /Cleanup-Wim`.
- **Vastleggen van een computer die niet gegeneraliseerd is.** Het image bevat dan computeridentiteit en werkt niet betrouwbaar als sjabloon.

## Controle achteraf

1. `dism /Get-WimInfo` op het nieuwe bestand toont het image met de gekozen naam.
2. Na toepassen start de testcomputer op en doorloopt de OOBE of het antwoordbestand.
3. Er staan geen mounts meer open (`dism /Get-MountedWimInfo`).

## Waarschuwingen

> [!GEVAAR] `/Apply-Image` en het voorbereiden van de schijf wissen gegevens op de doelpartitie. Doe dit alleen op een testcomputer of na een gecontroleerde back-up, en controleer de schijfletter dubbel.

***

---
id: ad-functional-level-verhogen
title: Domain en forest functional level controleren en verhogen
category: windows-server
subcategory: Active Directory
description: Het functional level van domein en forest bekijken en veilig verhogen met PowerShell, met de voorwaarden, de gevolgen en waarom je dit niet zomaar terugdraait.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Active Directory, PowerShell]
tags: [functional level, functionele niveau, domain functional level, forest functional level, dfl, ffl, Get-ADDomain, Get-ADForest, Set-ADDomainMode, Set-ADForestMode, Windows2016Domain, Windows2016Forest, domeinniveau verhogen, upgrade ad, nieuwe functies, domeincontroller upgrade, schema]
wp: [B1-K2-W1, P2-K1-W1]
related: [ad-ds-forest-installeren, ad-extra-domeincontroller-toevoegen, ad-gezondheidscheck-procedure, ad-recycle-bin-objecten-herstellen]
rights: Domain Admins voor het domein, Enterprise Admins voor het forest
status: general
source: Microsoft Learn - Active Directory Domain Services functional levels | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/active-directory-functional-levels | unverified | niet live gecontroleerd
---
## Doel

Het functional level bepaalt welke AD-functies beschikbaar zijn en welke versies domeincontrollers mogen hebben. Je kunt het pas verhogen als alle domeincontrollers de vereiste Windows Server-versie draaien. Het verhogen schakelt nieuwe functies in en sluit oudere domeincontrollers uit.

## Wanneer gebruik je dit?

- Je hebt de laatste oude domeincontroller vervangen en wilt nieuwe functies kunnen gebruiken.
- Je controleert het huidige niveau voor een migratie of audit.

## Voorbereiding

1. Controleer dat alle domeincontrollers de minimale versie draaien (`Get-ADDomainController -Filter * | Select-Object Name, OperatingSystem`).
2. Controleer replicatie en gezondheid (zie het artikel over de AD-gezondheidscheck).
3. Maak een back-up van minstens twee domeincontrollers, inclusief de systeemstatus.
4. Plan de wijziging in een rustig venster en informeer collega-beheerders.

## Commando's

Huidig niveau bekijken (alleen lezen).

```powershell safe
Get-ADDomain | Select-Object Name, DomainMode
Get-ADForest | Select-Object Name, ForestMode
Get-ADDomainController -Filter * | Select-Object Name, OperatingSystem
```

Het domeinniveau verhogen. De waarde moet bij jouw situatie passen.

```powershell danger admin
Set-ADDomainMode -Identity 'contoso.local' -DomainMode Windows2016Domain
```

Het forestniveau verhogen, nadat alle domeinen het vereiste niveau hebben.

```powershell danger admin
Set-ADForestMode -Identity 'contoso.local' -ForestMode Windows2016Forest
```

> [!VERIFIEER] Controleer op Microsoft Learn welke functional levels bestaan en wat het hoogste ondersteunde niveau is voor jouw domeincontrollers voor je een waarde kiest.

## Verwachte uitvoer

Voorbeelduitvoer van `Get-ADDomain`.

```text output
Name    DomainMode
----    ----------
contoso Windows2016Domain
```

## Veelvoorkomende fouten

- **Verhogen weigert.** Er staat nog een domeincontroller met een te oude versie in het domein. Haal hem weg of upgrade hem.
- **Geen herstelpad.** In de meeste gevallen kun je het niveau niet verlagen. Een terugweg is een herstel uit back-up.
- **Verwarring met het schema.** Het schemaniveau (objectVersion) staat los van het functional level en wordt bij het toevoegen van nieuwere domeincontrollers verhoogd.
- **Oudere applicaties.** Controleer of applicaties die AD gebruiken het nieuwe niveau ondersteunen.

## Controle achteraf

1. `Get-ADDomain` en `Get-ADForest` tonen het nieuwe niveau.
2. `repadmin /replsummary` en `dcdiag` zijn zonder fouten.
3. Nieuwe functies, zoals ondersteuning van beveiligingsfuncties, zijn beschikbaar.

## Waarschuwingen

> [!GEVAAR] Het verhogen van het functional level is in de praktijk niet terug te draaien. Voer het pas uit na een back-up en een planning.

***

---
id: folder-redirection-roaming-profiles-concept
title: Folder Redirection en roaming profiles: concept en inrichting
category: windows-server
subcategory: Gebruikersprofielen
description: Het verschil tussen roaming profiles, Folder Redirection en OneDrive Known Folder Move, de share- en NTFS-rechten, en de GPO-instelling voor omgeleide mappen.
kind: concept
platform: Windows Server 2019/2022, Windows 10/11
difficulty: gevorderd
tech: [Folder Redirection, Roaming Profiles, Group Policy, SMB]
tags: [folder redirection, mapomleiding, roaming profile, roaming profiles, zwervend profiel, gebruikersprofiel, documenten omleiden, bureaublad omleiden, profielpad, ProfilePath, fslogix, onedrive known folder move, kfm, home folder, homedirectory, share rechten, offline files, icacls, New-SmbShare]
wp: [B1-K1-W3, B1-K2-W1]
related: [fileserver-agdlp-smbshare, ntfs-rechten-icacls, gpo-ontwerp-ou-structuur-richtlijnen, netwerkshares-net-use-smbshare]
rights: Beheerder op de fileserver; Domain Admins of gedelegeerd GPO-beheer voor de beleidsinstelling
status: general
source: Microsoft Learn - Folder Redirection, Offline Files, and Roaming User Profiles overview | https://learn.microsoft.com/en-us/windows-server/storage/folder-redirection/folder-redirection-rup-overview | unverified | niet live gecontroleerd
---
## Doel

Gebruikers willen op elke computer dezelfde bestanden en instellingen. Er zijn drie veelgebruikte benaderingen. Dit artikel legt ze naast elkaar en toont de inrichting van Folder Redirection.

| Methode | Wat het doet | Opmerking |
| --- | --- | --- |
| Roaming profiles | Kopieert het hele profiel bij aanmelden en afmelden naar een share | Kan traag worden bij grote profielen |
| Folder Redirection | Leidt mappen zoals Documenten en Bureaublad om naar een share | Alleen de gekozen mappen, geen kopie bij aanmelden |
| OneDrive Known Folder Move | Verplaatst bekende mappen naar OneDrive | Cloudgebaseerd, vraagt een tenant en licentie |

> [!INFO] Voor virtuele bureaubladen en RDS gebruiken veel organisaties een profielcontainer-oplossing zoals FSLogix. Dat valt buiten dit artikel.

## Wanneer gebruik je dit?

- Gebruikers werken op meerdere computers of via RDS.
- Computers worden vaak vervangen en je wilt dat gegevens niet verloren gaan.
- Je wilt documenten centraal kunnen back-uppen.

## Inrichting van de share

Gebruik een eigen share op een fileserver, met rechten per gebruiker. Laat gebruikers niet elkaars mappen zien.

```powershell change admin
New-Item -Path 'D:\Gebruikersdata' -ItemType Directory -Force | Out-Null
New-SmbShare -Name 'Gebruikersdata$' -Path 'D:\Gebruikersdata' -FolderEnumerationMode AccessBased -ChangeAccess 'Authenticated Users'
```

De NTFS-rechten stel je zorgvuldig in. De basis: beheerders en SYSTEM hebben Full Control; Authenticated Users (of een gebruikersgroep) mag in de rootmap alleen een map aanmaken, zonder overerving naar bestaande submappen te lezen. Hoe de rechten er exact uit moeten zien staat in de documentatie van Microsoft.

> [!VERIFIEER] Controleer de aanbevolen NTFS-rechten voor de rootmap bij Folder Redirection op Microsoft Learn voor je de share in productie neemt.

De rechten en de share bekijken (alleen lezen).

```powershell safe
Get-SmbShare -Name 'Gebruikersdata$' | Select-Object Name, Path, FolderEnumerationMode
icacls 'D:\Gebruikersdata'
```

## Configuratie via GPO

1. Maak een GPO voor de gebruikers-OU.
2. Ga naar User Configuration, Policies, Windows Settings, Folder Redirection en kies de map (bijvoorbeeld Documents).
3. Kies Basic of Advanced, en bepaal de doellocatie, bijvoorbeeld een submap per gebruiker onder `\\SRV-FS01\Gebruikersdata$`.
4. Kies wat er met bestaande bestanden moet gebeuren (verplaatsen of niet) en wat er bij het verwijderen van het beleid gebeurt.

Een profielpad van een gebruiker bekijken (alleen lezen).

```powershell safe
Get-ADUser -Identity jjansen -Properties ProfilePath, HomeDirectory | Select-Object SamAccountName, ProfilePath, HomeDirectory
```

## Veelvoorkomende fouten

- **Map wordt niet omgeleid.** De GPO wordt niet toegepast (controleer `gpresult /r`) of de gebruiker heeft geen rechten op de share. Omleiding vindt plaats bij het aanmelden.
- **Trage aanmelding.** Roaming profiles zijn te groot. Beperk de gegevens in het profiel of kies voor omleiding.
- **Gebruikers zien elkaars bestanden.** De rechten op de rootmap zijn te ruim. Corrigeer de NTFS-rechten.
- **Offline-bestanden conflicteren.** Bepaal bewust of Offline Files aan moet staan.

## Controle achteraf

1. Een testgebruiker meldt zich aan en de map toont in de eigenschappen de netwerklocatie.
2. Bestanden verschijnen na het aanmelden op een tweede computer.
3. De back-up van de share draait en is getest.

***

---
id: certutil-certificaten-beheer-windows
title: certutil en certificaatopslag in Windows gebruiken
category: windows
subcategory: Certificaten
description: Certificaten bekijken, controleren en bevragen met certutil en de PowerShell-certificaatprovider, inclusief verloopdatums, hashes, ketencontrole en het triggeren van autoenrollment.
kind: command
platform: Windows 10/11, Windows Server 2019/2022
difficulty: gemiddeld
tech: [certutil, PowerShell, PKI]
tags: [certutil, certificaat, certificaten, certlm.msc, certmgr.msc, Cert:\LocalMachine\My, thumbprint, vingerafdruk, verloopdatum, NotAfter, certificaatketen, chain, crl, ocsp, certutil -dump, certutil -verify, certutil -hashfile, certutil -pulse, autoenrollment, pfx, cer, root ca]
wp: [B1-K2-W2, P2-K2-W1, B1-K1-W1]
related: [pki-certificaten-uitleg, tls-certificaten-openssl, adcs-certificaatsjablonen-autoenrollment, adcs-enterprise-ca-concept-installatie]
rights: Lezen kan als gewone gebruiker; machinecertificaten wijzigen vraagt een verhoogde sessie
status: general
source: Microsoft Learn - certutil | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/certutil | unverified | niet live gecontroleerd
---
## Doel

`certutil` is het standaardhulpmiddel van Windows voor certificaten en CA's. Samen met de PowerShell-provider `Cert:` kun je snel zien welke certificaten er zijn, wanneer ze verlopen en of de keten klopt.

## Wanneer gebruik je dit?

- Een dienst geeft een certificaatfout en je wilt weten welk certificaat actief is.
- Je wilt weten welke certificaten binnenkort verlopen.
- Je wilt controleren of een certificaat vertrouwd wordt en of de CRL bereikbaar is.

## Commando's

Certificaten in het computerarchief tonen met de verloopdatum, gesorteerd (alleen lezen).

```powershell safe
Get-ChildItem Cert:\LocalMachine\My | Sort-Object NotAfter | Select-Object Subject, NotAfter, Thumbprint
```

Certificaten die binnen 30 dagen verlopen.

```powershell safe
Get-ChildItem Cert:\LocalMachine\My | Where-Object { $_.NotAfter -lt (Get-Date).AddDays(30) } | Select-Object Subject, NotAfter, Thumbprint
```

Een certificaatbestand in leesbare vorm tonen.

```cmd safe
certutil -dump C:\Temp\server.cer
```

De keten en de intrekkingscontrole van een certificaat controleren. Dit benadert de CRL- of OCSP-adressen uit het certificaat.

```cmd safe
certutil -verify -urlfetch C:\Temp\server.cer
```

De hash van een bestand berekenen, bijvoorbeeld om een download te controleren.

```cmd safe
certutil -hashfile C:\Temp\bestand.iso SHA256
```

Het computerarchief in tekst tonen.

```cmd safe
certutil -store My
```

Autoenrollment direct laten uitvoeren op deze computer.

```cmd change admin
certutil -pulse
```

Een certificaat verwijderen uit het computerarchief. Controleer eerst de vingerafdruk, en maak zo nodig een export met sleutel als back-up.

```powershell danger admin
Remove-Item -Path 'Cert:\LocalMachine\My\<thumbprint>'
```

## Verwachte uitvoer

Voorbeelduitvoer van de eerste PowerShell-regel; waarden zijn verzonnen.

```text output
Subject                    NotAfter              Thumbprint
-------                    --------              ----------
CN=srv-app01.contoso.local 3/15/2027 9:12:44 AM  0123456789ABCDEF0123456789ABCDEF01234567
```

## Veelvoorkomende fouten

- **Keten niet vertrouwd.** De tussen- of rootcertificaten ontbreken in het vertrouwde archief. Importeer de CA-certificaten of publiceer ze via Group Policy.
- **Intrekkingsserver niet bereikbaar.** De CRL of OCSP-locatie is niet bereikbaar vanaf de client (firewall, proxy of verlopen CRL). `certutil -verify -urlfetch` toont dit.
- **Verkeerd archief bekeken.** Een computercertificaat staat in `LocalMachine`, een gebruikerscertificaat in `CurrentUser`.
- **Certificaat verlopen.** Vernieuw het via de CA of de sjabloon; controleer autoenrollment.

## Controle achteraf

1. Het juiste certificaat staat in het juiste archief met een geldige einddatum.
2. `certutil -verify` meldt geen fouten in de keten.
3. De dienst gebruikt het nieuwe certificaat (herstart de dienst indien nodig).

## Waarschuwingen

> [!WAARSCHUWING] Exporteer privesleutels alleen als dat echt nodig is en bescherm het `.pfx`-bestand met een sterk wachtwoord. Verwijder een certificaat pas als je zeker weet dat geen dienst het meer gebruikt.

***

---
id: windows-domein-toetreden-add-computer
title: Computer lid maken van een domein met Add-Computer
category: windows-server
subcategory: Active Directory
description: Een Windows-computer aan een domein toevoegen, hernoemen en weer uit het domein halen met PowerShell, met de controles vooraf en de veelvoorkomende fouten.
kind: procedure
platform: Windows 10/11, Windows Server 2019/2022
difficulty: beginner
tech: [PowerShell, Active Directory, DNS]
tags: [domein toetreden, domain join, Add-Computer, Remove-Computer, Rename-Computer, computer toevoegen aan domein, ou pad, OUPath, lid maken van domein, domein verlaten, secure channel, Test-ComputerSecureChannel, domain does not exist, vertrouwensrelatie, workstation trust, computerobject, join domain]
wp: [B1-K1-W3, B1-K2-W1]
related: [ad-secure-channel-diagnose, ad-gebruikers-groepen-powershell, dns-server-zones-records, windows-time-w32tm-ntp-domein]
rights: Lokale beheerder op de computer en een account met recht om computers aan het domein toe te voegen
status: general
source: Microsoft Learn - Add-Computer | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/add-computer | unverified | niet live gecontroleerd
---
## Doel

Een computer die lid is van het domein kan zich aanmelden met domeinaccounts, krijgt Group Policy en is beheerbaar. Dit artikel toont de PowerShell-aanpak die je kunt scripten.

## Voorbereiding

1. De computer heeft netwerk en gebruikt als DNS-server een domeincontroller (niet alleen een publieke DNS).
2. De tijd wijkt weinig af van die van het domein.
3. Je hebt de juiste OU-naam (distinguished name) waar het computerobject moet komen.
4. De computernaam is uniek; hernoem hem zo nodig eerst.

Controle van naamresolutie en huidige status (alleen lezen).

```powershell safe
Resolve-DnsName contoso.local
(Get-CimInstance Win32_ComputerSystem) | Select-Object Name, Domain, PartOfDomain
```

## Commando's

Een nieuwe naam instellen (herstart nodig).

```powershell change admin
Rename-Computer -NewName 'PC-0123'
```

Toetreden tot het domein in een specifieke OU, met herstart.

```powershell change admin
Add-Computer -DomainName 'contoso.local' -OUPath 'OU=Werkplekken,DC=contoso,DC=local' -Credential (Get-Credential) -Restart
```

Na de herstart de vertrouwensrelatie controleren (alleen lezen).

```powershell safe admin
Test-ComputerSecureChannel -Verbose
```

Uit het domein gaan en naar een werkgroep. Je hebt daarna alleen lokale accounts nodig en het computerobject in AD blijft staan tot je het uitschakelt of verwijdert.

```powershell danger admin
Remove-Computer -UnjoinDomainCredential (Get-Credential) -WorkgroupName 'WORKGROUP' -Restart
```

## Verwachte uitvoer

Voorbeelduitvoer van de controle op het domeinlidmaatschap.

```text output
Name     Domain         PartOfDomain
----     ------         ------------
PC-0123  contoso.local          True
```

## Veelvoorkomende fouten

- **Melding dat het domein niet bestaat of niet kan worden bereikt.** Meestal een DNS-probleem: de computer gebruikt niet de DNS-server van het domein. Controleer de DNS-instellingen en `Resolve-DnsName`.
- **Account heeft geen rechten.** Gewone gebruikers mogen standaard maar een beperkt aantal computers toevoegen, en alleen in de standaardcontainer. Gebruik een beheeraccount of delegeer rechten op de OU.
- **Computernaam bestaat al.** Er is al een computerobject met die naam in AD. Hergebruik het alleen als je weet dat de oude computer weg is.
- **Tijdverschil.** Kerberos weigert bij een te groot verschil.
- **Vertrouwensrelatie verbroken na herstel.** Zie het artikel over het secure channel.

## Controle achteraf

1. Het computerobject staat in de gewenste OU in AD.
2. Een domeingebruiker kan zich aanmelden.
3. `gpresult /r` laat toegepaste GPO's zien.

***

---
id: ad-verouderde-accounts-computers-opruimen
title: Verouderde computer- en gebruikersaccounts in AD opsporen en opruimen
category: windows-server
subcategory: Active Directory
description: Inactieve gebruikers- en computeraccounts vinden met Search-ADAccount, ze in stappen uitschakelen, verplaatsen en pas na een wachttijd verwijderen, met de valkuilen van LastLogonDate.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Active Directory, PowerShell]
tags: [verouderde accounts, stale accounts, inactieve computers, Search-ADAccount, AccountInactive, LastLogonDate, lastLogonTimestamp, Disable-ADAccount, Move-ADObject, Remove-ADComputer, opruimen ad, ad hygiene, quarantaine ou, computerobjecten, oude gebruikers, offboarding, ad onderhoud]
wp: [B1-K2-W2, P2-K2-W1]
related: [ad-gebruikers-groepen-powershell, ad-recycle-bin-objecten-herstellen, ad-gezondheidscheck-procedure, serviceaccounts-eigenaarschap-levenscyclus]
rights: Gedelegeerde rechten om accounts uit te schakelen, te verplaatsen en te verwijderen in de betreffende OU's
status: general
source: Microsoft Learn - Search-ADAccount | https://learn.microsoft.com/en-us/powershell/module/activedirectory/search-adaccount | unverified | niet live gecontroleerd
---
## Doel

In de loop van de tijd blijven computers en gebruikers staan die niet meer bestaan. Dat is een beveiligings- en beheerrisico. De veilige aanpak: eerst opsporen, dan uitschakelen, dan verplaatsen naar een quarantaine-OU, en pas na een wachttijd verwijderen.

## Belangrijk om te weten

Het attribuut `lastLogonTimestamp` (in PowerShell `LastLogonDate`) wordt niet bij elke aanmelding bijgewerkt, maar met een vertraging van enkele dagen (standaard tot ongeveer 14 dagen). Gebruik daarom een ruime inactiviteitsperiode, bijvoorbeeld 90 dagen of meer, en geen week. Sommige accounts (serviceaccounts, computers die zelden aan staan) zijn legitiem inactief.

## Stap 1: opsporen (alleen lezen)

Inactieve computers van meer dan 90 dagen.

```powershell safe
Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00 -ComputersOnly | Select-Object Name, LastLogonDate, Enabled, DistinguishedName | Sort-Object LastLogonDate
```

Inactieve gebruikers.

```powershell safe
Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00 -UsersOnly | Where-Object Enabled | Select-Object SamAccountName, LastLogonDate, DistinguishedName
```

Exporteer de lijst naar een bestand en laat hem door de afdelingen of eigenaren controleren voor je iets wijzigt.

```powershell safe
Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00 -ComputersOnly | Select-Object Name, LastLogonDate, DistinguishedName | Export-Csv C:\Temp\inactieve-computers.csv -NoTypeInformation
```

## Stap 2: uitschakelen en verplaatsen

Een goedgekeurde computer uitschakelen en naar een quarantaine-OU verplaatsen. Noteer de oorspronkelijke OU in de beschrijving.

```powershell change admin
$naam = 'PC-0456'
$computer = Get-ADComputer -Identity $naam -Properties Description
Set-ADComputer -Identity $computer -Description ("Uitgeschakeld " + (Get-Date -Format 'yyyy-MM-dd') + " uit " + $computer.DistinguishedName)
Disable-ADAccount -Identity $computer
Move-ADObject -Identity $computer.DistinguishedName -TargetPath 'OU=Quarantaine,DC=contoso,DC=local'
```

## Stap 3: verwijderen na de wachttijd

Verwijder pas na een afgesproken periode (bijvoorbeeld 60 tot 90 dagen) waarin niemand heeft geklaagd.

```powershell danger admin
Remove-ADComputer -Identity 'PC-0456' -Confirm
```

Is de AD-prullenbak ingeschakeld, dan kun je een verwijderd object een tijd herstellen (zie het artikel over de prullenbak). Zonder prullenbak niet.

## Verwachte uitvoer

Voorbeelduitvoer van stap 1; waarden zijn verzonnen.

```text output
Name     LastLogonDate         Enabled DistinguishedName
----     -------------         ------- -----------------
PC-0456  3/2/2026 10:11:09 AM     True CN=PC-0456,OU=Werkplekken,DC=contoso,DC=local
```

## Veelvoorkomende fouten

- **Te kort venster.** Door de vertraging van `LastLogonDate` kun je actieve accounts als inactief zien. Gebruik minstens 60 tot 90 dagen.
- **Serviceaccounts en reserve-apparaten verwijderd.** Controleer namen, beschrijvingen en eigenaren; sluit bekende uitzonderingen uit.
- **Computer is bij BitLocker of LAPS nog nodig.** Herstelsleutels en LAPS-wachtwoorden staan aan het computerobject; ze verdwijnen met het object.
- **Verwijderen zonder wachttijd.** Gebruikers die terugkomen na vakantie of ziekte missen hun account.

## Controle achteraf

1. De quarantaine-OU bevat de uitgeschakelde objecten met een datumnotitie.
2. Er komen geen meldingen binnen over ontbrekende computers of accounts.
3. Documenteer het aantal opgeruimde objecten en de wijze van terugdraaien.

## Waarschuwingen

> [!GEVAAR] Verwijderen van computer- en gebruikersobjecten verwijdert ook gekoppelde BitLocker-herstelsleutels en LAPS-wachtwoorden. Doe het alleen na de wachttijd en na goedkeuring van de eigenaar.

***
