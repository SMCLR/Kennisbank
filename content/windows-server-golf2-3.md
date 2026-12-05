---
id: windows-server-gpo-central-store-admx-beheer
title: GPO Central Store opzetten en ADMX-sjablonen beheren
category: windows-server
subcategory: Group Policy
description: Richt een centrale ADMX-opslag in SYSVOL in zodat alle domeinbeheerders met dezelfde actuele Group Policy-beheersjablonen werken.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Active Directory, Group Policy, SYSVOL, ADMX]
tags: [gpo, central-store, admx, adml, policydefinitions, sysvol, group-policy, beheersjablonen, administrative-templates, windows-server]
wp: [B1-K1-W2, B1-K2-W1]
related: [gpo-beheer-powershell, windows-server-gpo-preferences-item-level-targeting, dfs-namespaces-en-replicatie, ad-replicatie-repadmin-dcdiag]
status: practice
errorcodes: []
source: Microsoft Learn - Create and manage the Central Store | https://learn.microsoft.com/en-us/troubleshoot/windows-client/group-policy/create-and-manage-central-store | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik een Group Policy Central Store zodra meerdere beheerders of werkstations Group Policy Objects (GPO's) bewerken. Zonder Central Store leest de Group Policy Management Editor (`gpedit.msc` / `gpmc.msc`) de lokale map `C:\Windows\PolicyDefinitions` van de beheercomputer. Met een Central Store staan alle `.admx`- en `.adml`-bestanden op een centrale plek in `SYSVOL` en worden ze via DFS Replication automatisch naar alle Domain Controllers gerepliceerd.

## Opbouw en bestandsstructuur

| Onderdeel | Locatie of extensie | Functie |
| :--- | :--- | :--- |
| Lokale bronmap | `C:\Windows\PolicyDefinitions` | Standaard ADMX-sjablonen van de Windows-versie op de lokale machine |
| Centrale opslag | `\\contoso.local\SYSVOL\contoso.local\Policies\PolicyDefinitions` | Gedeelde map die door GPMC op alle beheerwerkstations wordt gebruikt |
| Taalonafhankelijk sjabloon | `.admx` | Bevat de technische registerpaden, beleidssleutels en opties |
| Taalbestand | `.adml` (bijv. in `en-US` en `nl-NL`) | Bevat de leesbare teksten en uitleg per taal voor de editor |
| Derde partijen | `msedge.admx`, `chrome.admx`, `office16.admx` | Extra beheersjablonen voor browsers en applicaties |

> [!VERIFIEER] Download voor Windows 11-clients altijd het nieuwste Administrative Templates-pakket (`.msi`) van Microsoft voor de hoogste build in de omgeving; oudere Windows Server-versies bevatten standaard niet de nieuwste Windows 11-instellingen.

## Central Store aanmaken en bijwerken

Kopieer de sjablonen bij voorkeur vanaf de nieuwste Windows-client of een uitgepakt Microsoft ADMX-pakket naar `SYSVOL` op de PDC Emulator (`DC-01`). Maak eerst een reservekopie van een bestaande map voordat je bestanden overschrijft.

```powershell change admin
# Variabelen voor het domein en de bronmap met actuele ADMX-bestanden
$Domain = "contoso.local"
$SourcePath = "C:\Temp\ADMX-Win11-24H2\PolicyDefinitions"
$CentralStore = "\\$Domain\SYSVOL\$Domain\Policies\PolicyDefinitions"
$BackupPath = "C:\Backup\PolicyDefinitions-$(Get-Date -Format 'yyyyMMdd')"

# Maak een back-up als de Central Store al bestaat
if (Test-Path $CentralStore) {
    Copy-Item -Path $CentralStore -Destination $BackupPath -Recurse -Force
} else {
    New-Item -Path $CentralStore -ItemType Directory -Force | Out-Null
}

# Kopieer alle ADMX-bestanden en uitsluitend benodigde taalmappen (en-US en nl-NL)
Copy-Item -Path "$SourcePath\*.admx" -Destination $CentralStore -Force
foreach ($Lang in @("en-US", "nl-NL")) {
    if (Test-Path "$SourcePath\$Lang") {
        New-Item -Path "$CentralStore\$Lang" -ItemType Directory -Force | Out-Null
        Copy-Item -Path "$SourcePath\$Lang\*.adml" -Destination "$CentralStore\$Lang" -Force
    }
}
```

Controleer na het bijwerken of elk `.admx`-bestand een bijbehorend `.adml`-taalbestand heeft in `en-US`, zodat de editor geen ontbrekende resource-meldingen geeft.

```powershell safe
$CentralStore = "\\contoso.local\SYSVOL\contoso.local\Policies\PolicyDefinitions"
$AdmxNames = (Get-ChildItem "$CentralStore\*.admx").BaseName
$AdmlNames = (Get-ChildItem "$CentralStore\en-US\*.adml").BaseName
Compare-Object -ReferenceObject $AdmxNames -DifferenceObject $AdmlNames
```

## Voorbeeld

Na het uitrollen op `DC-01` (`10.20.10.5`) toont het controlecommando of alle bestanden compleet zijn en bevestigt GPMC dat de Central Store actief is.

```text output
PS C:\> (Get-ChildItem "\\contoso.local\SYSVOL\contoso.local\Policies\PolicyDefinitions\*.admx").Count
248
PS C:\> (Get-ChildItem "\\contoso.local\SYSVOL\contoso.local\Policies\PolicyDefinitions\en-US\*.adml").Count
248
PS C:\> Compare-Object $AdmxNames $AdmlNames

(Geen uitvoer: alle 248 ADMX-bestanden hebben een bijbehorend en-US ADML-bestand)
```

In de Group Policy Management Editor verschijnt onder **Computer Configuration** > **Policies** > **Administrative Templates** de melding: `Policy definitions (ADMX files) retrieved from the central store`.

## Veelvoorkomende fouten

- **Ontbrekend `.adml`-bestand bij een nieuw `.admx`-sjabloon:** De editor toont een foutmelding bij het openen van Administrative Templates. Kopieer altijd zowel `.admx` als de bijbehorende taalmap (`en-US`, en bij Nederlandse beheerwerkstations ook `nl-NL`).
- **Oudere ADMX-bestanden overschrijven nieuwere versies:** Verouderde sjablonen van een oudere server kunnen nieuwere beleidsopties verbergen. Werk de Central Store altijd bij vanaf de nieuwste Windows-build en test eerst in een staging-map.
- **Conflicterende namespaces (zoals `Microsoft.Policies.WindowsStore` of oude Office-bestanden):** Bij upgrades blijven soms hernoemde oude `.admx`-bestanden achter die dezelfde namespace claimen. Verwijder het verouderde duplicaat na controle tegen de back-up.
- **Onnodig alle taalmappen kopiëren:** Het plaatsen van tientallen ongebruikte talen vergroot de `SYSVOL`-replicatielast tussen sites. Beperk de mappen tot `en-US` en de talen die beheerders daadwerkelijk gebruiken.

## Controle achteraf

Open `gpmc.msc` op een beheerwerkstation (zoals `ADM-01`), bewerk een test-GPO en controleer onder **Administrative Templates** of de bronvermelding op `retrieved from the central store` staat. Controleer daarnaast met `dfsrdiag backlog` of de nieuwe bestanden op alle Domain Controllers in `SYSVOL` zijn aangekomen.
---
id: windows-server-gpo-preferences-item-level-targeting
title: GPO Preferences en Item-Level Targeting configureren
category: windows-server
subcategory: Group Policy
description: Pas flexibele gebruikers- en computerinstellingen zoals netwerkstations en registerwaarden gericht toe met Group Policy Preferences en Item-Level Targeting.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Group Policy, Active Directory, Windows Server, PowerShell]
tags: [gpo, gpp, group-policy-preferences, item-level-targeting, ilt, netwerkstations, drive-maps, registry, printers, windows-server]
wp: [B1-K1-W2, B1-K2-W1]
related: [gpo-beheer-powershell, windows-server-gpo-central-store-admx-beheer, fileserver-agdlp-smbshare, ad-gebruikers-groepen-powershell]
status: practice
errorcodes: []
source: Microsoft Learn - Group Policy Preferences | https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/dn581922(v=ws.11) | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Group Policy Preferences (GPP) wanneer je instellingen wilt uitrollen die traditionele GPO-beleidsregels niet dekken — zoals netwerkstations koppelen, printers toevoegen, snelkoppelingen plaatsen of specifieke registerwaarden beheren. Met Item-Level Targeting (ILT) bepaal je per afzonderlijk GPP-item exact op welke gebruiker of computer de instelling van toepassing is, zonder tientallen losse GPO's en OU's te hoeven maken.

## Acties en targetingcriteria

| GPP-actie | Gedrag op de client | Typisch gebruik |
| :--- | :--- | :--- |
| **Create** | Maakt het item alleen aan als het nog niet bestaat | Eenmalige standaardinstelling die de gebruiker mag wijzigen |
| **Replace** | Verwijdert het bestaande item en maakt het volledig opnieuw aan | Volledig resetten (let op: bij Drive Maps verbreekt dit kort de sessie) |
| **Update** | Wijzigt het bestaande item of maakt het aan als het ontbreekt | Meest aanbevolen voor netwerkstations, registerwaarden en printers |
| **Delete** | Verwijdert het item als het bestaat | Opruimen van oude netwerkschijven of verouderde snelkoppelingen |

Veelgebruikte Item-Level Targeting-criteria onder het tabblad **Common** > **Item-level targeting** > **Targeting**:

- **Security Group:** Past het item alleen toe voor leden van een specifieke AD-groep (bijv. `CONTOSO\GG-Financien`).
- **IP Address Range:** Koppelt bijvoorbeeld lokale afdelingsprinters op basis van het subnet (`10.20.30.0` - `10.20.30.255`).
- **Operating System:** Scheidt instellingen tussen Windows 11-werkstations en Windows Server-sessiehosts.
- **Combinatielogica:** Koppel voorwaarden met `AND`, `OR`, `IS` en `IS NOT`, of groepeer ze in een `Collection`.

> [!VERIFIEER] Gebruik voor Drive Maps en Printers onder **User Configuration** vrijwel altijd **Update** in plaats van **Replace**, en vink onder **Common** de optie **Run in logged-on user's security context** aan wanneer de share-rechten per gebruiker verschillen.

## Configuratie en controle via PowerShell

Hoewel je GPP-items en ILT-filters grafisch aanmaakt in `gpmc.msc` (onder **User Configuration** > **Preferences** > **Windows Settings** > **Drive Maps**), kun je het eindresultaat en de XML-definitie van een GPO snel met PowerShell exporteren en inspecteren.

```powershell safe
# Exporteer de GPO-configuratie inclusief Preferences en ILT-filters naar XML
$GpoName = "USR-DriveMaps-Afdelingen"
$ReportPath = "C:\Temp\GPO-DriveMaps.xml"
Get-GPOReport -Name $GpoName -ReportType Xml -Path $ReportPath

# Lees geconfigureerde Drive Maps uit het XML-rapport
[xml]$Xml = Get-Content -Path $ReportPath
$Xml.GPO.User.ExtensionData.Extension.DriveMapSettings.Drive |
    Select-Object name, @{N='Action';E={$_.Properties.action}}, @{N='Path';E={$_.Properties.path}}, @{N='Label';E={$_.Properties.label}}
```

Forceer op een testwerkstation een beleidsupdate en controleer direct het Resultant Set of Policy (RSoP):

```cmd change admin
gpupdate /force
gpresult /r /scope user
```

## Voorbeeld

Op werkstation `WKS-042` (`10.20.30.42`) is de GPO `USR-DriveMaps-Afdelingen` gekoppeld aan `OU=Gebruikers,DC=contoso,DC=local`. Binnen dezelfde GPO krijgt een gebruiker in `GG-Financien` de `F:`-schijf naar `\\SRV-FS01\Financien$` en iedere gebruiker de algemene `G:`-schijf.

```text output
PS C:\> $Xml.GPO.User.ExtensionData.Extension.DriveMapSettings.Drive | Select-Object name, Action, Path, Label

name Action Path                        Label
---- ------ ----                        -----
G:   U      \\SRV-FS01\Algemeen$        Algemeen
F:   U      \\SRV-FS01\Financien$       Financien
P:   U      \\SRV-FS01\Projecten$       Projecten

C:\> gpresult /r /scope user
Applied Group Policy Objects
-----------------------------
    USR-DriveMaps-Afdelingen
    Default Domain Policy
```

## Veelvoorkomende fouten

- **Replace gebruiken bij Drive Maps:** Bij elke achtergrondverversing (elke 90-120 minuten) wordt de netwerkschijf kort losgekoppeld en opnieuw aangemaakt, waardoor geopende Excel- of databasebestanden kunnen vastlopen. Gebruik altijd **Update**.
- **Verkeerde gebruikerscontext bij netwerkbronnen:** Zonder **Run in logged-on user's security context** voert de client de GPP soms onder het `SYSTEM`-account uit, waardoor gebruikersgroepen of share-permissies niet kloppen.
- **Trage aanmelding door zware ILT-queries:** Te veel WMI- of LDAP-queries binnen Item-Level Targeting vertragen het inloggen merkbaar. Gebruik waar mogelijk snelle controles zoals **Security Group** of **IP Address Range**.
- **Optioneel verwijderen bij vervallen voorwaarde vergeten:** Als een gebruiker uit `GG-Financien` wordt gehaald, blijft de `F:`-schijf bestaan tenzij **Remove this item when it is no longer applied** is aangevinkt (let op: dit dwingt automatisch de actie **Replace** af, dus overweeg bij Drive Maps een expliciet **Delete**-item met `IS NOT` op de groep).

## Controle achteraf

Open **Event Viewer** op de testclient en ga naar **Applications and Services Logs** > **Microsoft** > **Windows** > **GroupPolicy** > **Operational**, of controleer de **Application**-log op bron `Group Policy Drive Maps` voor eventuele waarschuwingen. Verifieer daarnaast met `net use` of alleen de bedoelde schijfletters voor de ingelogde gebruiker zijn gekoppeld.
---
id: windows-server-ad-sites-kosten-replicatieinterval
title: AD Sites, Site Links, kosten en replicatie-interval configureren
category: windows-server
subcategory: Active Directory
description: Optimaliseer Active Directory-replicatie en clientaanmeldingen over meerdere vestigingen door subnets, site links, kosten en replicatie-intervallen correct in te richten.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Active Directory, AD Sites and Services, KCC, PowerShell]
tags: [ad-sites, site-links, subnets, replicatie, replication-interval, site-link-cost, kcc, istg, bridgehead, windows-server]
wp: [B1-K1-W2, B1-K2-W2]
related: [ad-replicatie-repadmin-dcdiag, ad-ds-forest-installeren, ad-fsmo-rollen-netdom-ntdsutil, windows-server-ntds-dit-onderhoud-defragmentatie]
status: practice
errorcodes: []
source: Microsoft Learn - Active Directory Replication Concepts | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/replication/active-directory-replication-concepts | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Active Directory Sites and Services zodra een organisatie meerdere fysieke vestigingen of gescheiden WAN-netwerken heeft met eigen Domain Controllers. Door subnets aan sites te koppelen melden clients zich aan bij hun lokale Domain Controller, en via Site Links bepaal je langs welke route en hoe vaak AD-wijzigingen tussen vestigingen worden gerepliceerd.

## Kernbegrippen voor inter-site replicatie

| Onderdeel | Standaardwaarde | Betekenis en werking |
| :--- | :--- | :--- |
| **Site** | `Default-First-Site-Name` | Groep goed verbonden IP-subnets (hoge bandbreedte, lage latency) |
| **Subnet** | Geen (zelf toevoegen) | Koppelt een IP-reeks (bijv. `10.20.20.0/24`) aan een specifieke Site |
| **Site Link Cost** | `100` | Lagere waarde betekent hogere voorkeur bij routering door de KCC |
| **Replication Frequency** | `180` minuten (min. `15`) | Interval tussen inter-site replicaties via geplande pulls |
| **Change Notification** | Uit tussen sites | Met bit `0x1` (`USE_NOTIFY`) op de Site Link repliceren wijzigingen binnen ~15 seconden |
| **ISTG / KCC** | Automatisch actief | Berekent elke 15 minuten de optimale replicatietopologie tussen sites |

> [!VERIFIEER] Schakel inter-site Change Notification (`options = 1`) alleen in op snelle, betrouwbare WAN-verbindingen met voldoende bandbreedte; op trage of betaalde verbindingen verhoogt dit het replicatieverkeer buiten het schema om.

## Sites, Subnets en Site Links inrichten via PowerShell

Onderstaand voorbeeld richt een hoofdkantoor (`HQ-Utrecht`) en een nevenvestiging (`Branch-Eindhoven`) in, koppelt de bijbehorende subnets en stelt een Site Link in met kosten `50` en een interval van `15` minuten.

```powershell change admin
Import-Module ActiveDirectory

# Hernoem de standaard site en maak een tweede site aan
Rename-ADObject -Identity "CN=Default-First-Site-Name,CN=Sites,CN=Configuration,DC=contoso,DC=local" -NewName "HQ-Utrecht"
New-ADReplicationSite -Name "Branch-Eindhoven" -Description "Vestiging Eindhoven"

# Koppel IP-subnets aan de juiste sites
New-ADReplicationSubnet -Name "10.20.10.0/24" -Site "HQ-Utrecht" -Location "Utrecht"
New-ADReplicationSubnet -Name "10.20.20.0/24" -Site "Branch-Eindhoven" -Location "Eindhoven"

# Maak een Site Link met lagere kosten en korter interval (15 min)
New-ADReplicationSiteLink -Name "LINK-HQ-Eindhoven" `
    -SitesIncluded "HQ-Utrecht", "Branch-Eindhoven" `
    -Cost 50 `
    -ReplicationFrequencyInMinutes 15 `
    -InterSiteTransportProtocol IP

# Optioneel: schakel Change Notification (USE_NOTIFY = 1) in op de Site Link
Set-ADReplicationSiteLink -Identity "LINK-HQ-Eindhoven" -Replace @{ options = 1 }
```

Verplaats daarna de Domain Controller van de vestiging naar zijn eigen site en forceer de KCC-topologieberekening:

```powershell change admin
Move-ADDirectoryServer -Identity "DC-02" -Site "Branch-Eindhoven"
repadmin /kcc *
```

## Voorbeeld

Controle van de aangemaakte sites, subnets en replicatieverbindingen op `DC-01` (`10.20.10.5`) laat direct zien hoe de KCC de verbinding met `DC-02` (`10.20.20.5`) heeft opgebouwd.

```text output
PS C:\> Get-ADReplicationSiteLink -Filter * | Format-Table Name, Cost, ReplicationFrequencyInMinutes, SitesIncluded -AutoSize

Name              Cost ReplicationFrequencyInMinutes SitesIncluded
----              ---- ----------------------------- -------------
DEFAULTIPSITELINK  100                           180 {CN=HQ-Utrecht,CN=Sites,...}
LINK-HQ-Eindhoven   50                            15 {CN=HQ-Utrecht,..., CN=Branch-Eindhoven,...}

PS C:\> repadmin /replsummary
Source DSA          largest delta    fails/total %%   error
 DC-01                     04m:12s    0 /   5    0
 DC-02                     04m:18s    0 /   5    0
```

## Veelvoorkomende fouten

- **Vergeten subnets toe te voegen:** Clients uit een onbekend subnet krijgen in `netlogon.log` de melding `NO_CLIENT_SITE` en melden zich willekeurig aan bij een Domain Controller op een andere locatie over de WAN-link.
- **Alle sites in `DEFAULTIPSITELINK` laten staan:** Als je nieuwe sites niet uit de standaard link haalt of dubbele links laat bestaan met vergelijkbare kosten, kiest de KCC mogelijk een ongewenste route.
- **Handmatige NTDS-verbindingsobjecten aanmaken:** Zelf aangemaakte verbindingen worden niet automatisch hersteld bij een storing op een DC. Laat de KCC altijd de verbindingen beheren via Site Links en kosten.
- **Kosten verkeerd interpreteren:** Sommige beheerders geven de snelste verbinding een hoog getal. In Active Directory heeft een **lager** kostengetal altijd voorrang (bijv. `50` voor glasvezel, `200` voor een VPN-back-up).

## Controle achteraf

Controleer op een client in Eindhoven via `nltest /dsgetsite` of de juiste site (`Branch-Eindhoven`) wordt herkend. Draai op `DC-01` de opdrachten `repadmin /showrepl` en `dcdiag /test:topology` om te verifiëren dat alle partities foutloos tussen de sites repliceren.
---
id: windows-server-ntds-dit-onderhoud-defragmentatie
title: NTDS.dit onderhouden en offline defragmenteren met ntdsutil
category: windows-server
subcategory: Active Directory
description: Onderhoud de Active Directory-database NTDS.dit, controleer op vrijgekomen schijfruimte en voer veilig een offline defragmentatie uit met ntdsutil.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Active Directory, NTDS.dit, ntdsutil, ESE]
tags: [ntds-dit, ntdsutil, defragmentatie, offline-defrag, active-directory, ese-database, compact-to, integrity, garbage-collection, windows-server]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [ad-fsmo-rollen-netdom-ntdsutil, ad-replicatie-repadmin-dcdiag, windows-server-backup-wbadmin, windows-server-ad-sites-kosten-replicatieinterval]
status: practice
errorcodes: []
source: Microsoft Learn - Perform offline defragmentation of the Active Directory database | https://learn.microsoft.com/en-us/troubleshoot/windows-server/active-directory/offline-defragmentation-active-directory-database | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Active Directory slaat alle directorygegevens op in de Extensible Storage Engine (ESE)-database `ntds.dit`. Elke 12 uur voert elke Domain Controller automatisch een **online defragmentatie** uit tijdens garbage collection, maar dit verkleint de bestandsgrootte op schijf niet — vrijgekomen ruimte blijft als interne whitespace in `ntds.dit` staan. Voer alleen een **offline defragmentatie** uit na grote opruimacties (zoals het verwijderen van duizenden gebruikers- of computerobjecten) wanneer je schijfruimte wilt terugwinnen.

## Databasebestanden en onderhoudsvormen

| Bestand of proces | Standaardpad | Functie |
| :--- | :--- | :--- |
| `ntds.dit` | `C:\Windows\NTDS\ntds.dit` | Hoofddatabase met schema-, configuratie- en domeinpartities |
| `edb.log` / `edb*.log` | `C:\Windows\NTDS\` | Transactielogs die wijzigingen bufferen voordat ze naar `ntds.dit` gaan |
| `edb.chk` | `C:\Windows\NTDS\` | Checkpoint-bestand dat bijhoudt welke logs al zijn weggeschreven |
| `res1.log` / `res2.log` | `C:\Windows\NTDS\` | Gereserveerde noodruimte (10 MB per bestand) bij een volle schijf |
| **Online defrag** | Automatisch (elke 12 uur) | Herordent interne pagina's; geen downtime, bestand wordt niet kleiner |
| **Offline defrag** | Handmatig met `ntdsutil` | Schrijft een compacte `ntds.dit` weg; vereist gestopte `NTDS`-service |

> [!VERIFIEER] Maak vooraf altijd een volledige System State-back-up met `wbadmin` en controleer of er minstens 110% van de huidige `ntds.dit`-grootte aan vrije schijfruimte beschikbaar is in de tijdelijke doelmap. In een omgeving met meerdere DC's is een verse herpromotie van een DC soms sneller en veiliger dan offline defragmentatie.

## Whitespace controleren en offline defragmenteren

Controleer eerst hoeveel whitespace er in `ntds.dit` aanwezig is door Garbage Collection-logging kort op niveau `1` te zetten en Event ID `1646` in de Directory Service-log te bekijken.

```powershell change admin
# Schakel diagnostische logging voor Garbage Collection in (niveau 1)
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Diagnostics" -Name "6 Garbage Collection" -Value 1

# Bekijk Event ID 1646 na de volgende garbage collection-cyclus
Get-WinEvent -FilterHashtable @{ LogName = 'Directory Service'; Id = 1646 } -MaxEvents 3 |
    Format-List TimeCreated, Message
```

Stop vervolgens op de betreffende Domain Controller (terwijl minimaal een andere DC in het domein online blijft) de `NTDS`-service en compacteer de database met `ntdsutil`:

```powershell change admin
# Maak doelmap aan en stop de Active Directory-service
New-Item -Path "C:\Temp\NTDSCompact" -ItemType Directory -Force | Out-Null
Stop-Service -Name NTDS -Force
```

Voer daarna de offline defragmentatie en integriteitscontrole uit via `ntdsutil`:

```cmd change admin
ntdsutil
activate instance ntds
files
compact to C:\Temp\NTDSCompact
quit
quit
```

Kopieer het gecompacteerde bestand terug, verwijder de oude transactielogs (zodat er geen mismatch met de nieuwe database ontstaat), controleer de integriteit en start `NTDS` opnieuw:

```powershell change admin
Copy-Item -Path "C:\Temp\NTDSCompact\ntds.dit" -Destination "C:\Windows\NTDS\ntds.dit" -Force
Remove-Item -Path "C:\Windows\NTDS\*.log" -Force
esentutl /g "C:\Windows\NTDS\ntds.dit"
Start-Service -Name NTDS
```

## Voorbeeld

Op `DC-01` (`10.20.10.5`) kromp `ntds.dit` na het verwijderen van 15.000 verouderde objecten en het verstrijken van de tombstone lifetime van 4,2 GB naar 1,1 GB.

```text output
file maintenance: compact to C:\Temp\NTDSCompact
Initiating DEFRAGMENTATION mode...
    Source Database: C:\Windows\NTDS\ntds.dit
    Target Database: C:\Temp\NTDSCompact\ntds.dit

                  Defragmentation  Status (%% complete)

          0    10   20   30   40   50   60   70   80   90  100
          |----|----|----|----|----|----|----|----|----|----|
          ...................................................

Copying C:\Temp\NTDSCompact\ntds.dit to C:\Windows\NTDS\ntds.dit
Deleting old log files: C:\Windows\NTDS\*.log
Operation completed successfully in 142.6 seconds.
```

## Veelvoorkomende fouten

- **Oude `.log`-bestanden laten staan na het terugplaatsen van `ntds.dit`:** De `NTDS`-service start dan niet meer op omdat de logreeks niet overeenkomt met de gecompacteerde database. Verwijder altijd de oude `.log`-bestanden voordat je `NTDS` start.
- **Defragmenteren voordat de Tombstone Lifetime is verstreken:** Verwijderde objecten blijven standaard 180 dagen als tombstone of in de AD Recycle Bin bestaan. Zolang ze niet definitief door garbage collection zijn opgeruimd, levert offline defragmentatie nauwelijks ruimtewinst op.
- **Te weinig schijfruimte voor de doelmap:** Als de doelschijf volloopt tijdens `compact to`, breekt `ntdsutil` af. Gebruik een partitie met ruim voldoende vrije capaciteit.
- **Diagnostische logging op niveau 1 of hoger laten staan:** Zet `6 Garbage Collection` na de controle weer terug naar `0` om onnodige vulling van de Directory Service-eventlog te voorkomen.

## Controle achteraf

Verifieer dat de `NTDS`-service draait met `Get-Service NTDS`, controleer de nieuwe bestandsgrootte via `Get-Item C:\Windows\NTDS\ntds.dit` en draai `dcdiag /q` en `repadmin /replsummary` om te bevestigen dat de Domain Controller zonder fouten repliceert.
---
id: windows-server-azure-ad-connect-sync-filtering
title: Microsoft Entra Connect Sync en synchronisatiefiltering beheren
category: windows-server
subcategory: Hybride Identiteit
description: Configureer en beheer synchronisatiefiltering tussen on-premises Active Directory en Microsoft Entra ID met Microsoft Entra Connect Sync en de ADSync-module.
kind: procedure
platform: Windows Server 2022/2025 & Microsoft Entra ID
difficulty: gevorderd
tech: [Microsoft Entra Connect, Active Directory, Microsoft Entra ID, PowerShell]
tags: [entra-connect, azure-ad-connect, adsync, sync-filtering, ou-filtering, hybrid-identity, delta-sync, initial-sync, staging-mode, windows-server]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [entra-id-gebruikers-groepen-graph, ad-gebruikers-groepen-powershell, intune-apparaatbeheer-concept, azure-basisbegrippen-resourcegroepen-vm]
status: practice
errorcodes: []
source: Microsoft Learn - Microsoft Entra Connect Sync Configure filtering | https://learn.microsoft.com/en-us/entra/identity/hybrid/connect/how-to-connect-sync-configure-filtering | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik Microsoft Entra Connect Sync (voorheen Azure AD Connect) om on-premises Active Directory-gebruikers, -groepen en -apparaten te synchroniseren naar Microsoft Entra ID. Met synchronisatiefiltering voorkom je dat serviceaccounts, testgebruikers of lokale beheerdersaccounts ongewenst in de cloud terechtkomen, en houd je volledige controle over welke objecten binnen de synchronisatiescope vallen.

## Overzicht van filtermethoden

| Filtermethode | Configuratieplek | Geschikt voor | Aandachtspunt |
| :--- | :--- | :--- | :--- |
| **Domein- en OU-filtering** | Entra Connect Wizard (**Domain and OU filtering**) | Productie (aanbevolen standaard) | Vereist een schone OU-structuur voor cloudfuncties |
| **Attribuutfiltering** | Synchronization Rules Editor (`cloudFiltered`) | Fijnmazige uitzonderingen binnen een OU | Gebruik een eigen inbound-regel met lagere precedentie (< 100) |
| **Groepsfiltering** | Entra Connect Wizard (alleen tijdens eerste installatie) | Kleine pilots en testomgevingen | Niet ondersteund voor grote productieomgevingen |
| **Staging Mode** | Entra Connect Wizard (**Configure staging mode**) | Testen van filterwijzigingen en failover-server | Importeert en berekent wijzigingen maar exporteert niets naar de cloud |

> [!VERIFIEER] Microsoft adviseert voor nieuwe en eenvoudige hybride omgevingen ook Microsoft Entra Cloud Sync te overwegen; gebruik Microsoft Entra Connect Sync wanneer geavanceerde attribuuttransformaties, device writeback of grote aantallen objecten (> 150.000) vereist zijn.

## Synchronisatieschema en filterwijzigingen beheren

Controleer op de synchronisatieserver (`SRV-SYNC01`) eerst de huidige plannerinstellingen en schakel automatische synchronisatie tijdelijk uit voordat je filterregels of OU-selecties aanpast.

```powershell safe
Import-Module ADSync
# Bekijk de huidige synchronisatie-instellingen, staging mode en deletion threshold
Get-ADSyncScheduler
Get-ADSyncExportDeletionThreshold
```

Pas na het pauzeren van de scheduler de OU-selectie aan in de **Microsoft Entra Connect**-wizard (of via de **Synchronization Service Manager** > **Connectors** > **Properties** > **Configure Directory Partitions** > **Containers**). Start daarna een volledige synchronisatiecyclus zodat filterwijzigingen direct op alle objecten worden toegepast:

```powershell change admin
# Pauzeer de scheduler tijdens het aanpassen van filterregels
Set-ADSyncScheduler -SyncCycleEnabled $false

# Na het opslaan van de OU- of attribuutfilter: hervat de scheduler
Set-ADSyncScheduler -SyncCycleEnabled $true

# Voer een Initial Sync uit na wijziging van OU- of attribuutfilters
Start-ADSyncSyncCycle -PolicyType Initial

# Gebruik Delta Sync voor reguliere kleine AD-wijzigingen (wachtwoord, naam, groepslidmaatschap)
Start-ADSyncSyncCycle -PolicyType Delta
```

## Voorbeeld

Op synchronisatieserver `SRV-SYNC01` (`10.20.10.25`) wordt de huidige configuratie opgevraagd en daarna een `Initial`-synchronisatie gestart nadat de OU `OU=ServiceAccounts,DC=contoso,DC=local` uit de sync-scope is gehaald.

```text output
PS C:\> Get-ADSyncScheduler

AllowedSyncCycleInterval            : 00:30:00
CurrentlyEffectiveSyncCycleInterval : 00:30:00
CustomizedSyncCycleInterval         :
NextSyncCyclePolicyType             : Delta
NextSyncCycleStartTimeInUTC         : 12/2/2026 11:00:00 AM
PurgeRunHistoryInterval             : 7.00:00:00
SyncCycleEnabled                    : True
MaintenanceEnabled                  : True
StagingModeEnabled                  : False

PS C:\> Start-ADSyncSyncCycle -PolicyType Initial

Result
------
Success
```

## Veelvoorkomende fouten

- **Een OU uitvinken veroorzaakt soft-deletes in Microsoft Entra ID:** Gebruikers die buiten de sync-scope vallen worden in de cloud verplaatst naar **Deleted users** (30 dagen herstelbaar) en verliezen direct hun Microsoft 365-licenties en mailboxtoegang. Controleer de impact altijd vooraf.
- **Export Deletion Threshold blokkeert de export:** Wanneer een foutieve filterwijziging meer dan 500 objecten tegelijk wil verwijderen, stopt de export automatisch met `stopped-deletion-threshold-exceeded`. Onderzoek eerst de oorzaak in plaats van de beveiliging blind te verlagen.
- **Alleen een Delta Sync draaien na wijziging van sync-regels:** Aangepaste attribuut- of OU-filters worden pas betrouwbaar op bestaande objecten toegepast na een `Initial`-cyclus.
- **Standaard synchronisatieregels direct aanpassen:** Bij een update van Microsoft Entra Connect worden standaardregels overschreven. Kloont altijd een regel en geef de kopie een eigen naam en een precedentie onder `100`.

## Controle achteraf

Open de **Synchronization Service Manager** (`miisclient.exe`) op `SRV-SYNC01` en controleer onder **Operations** of de stappen `Full Import`, `Full Synchronization` en `Export` de status `success` tonen. Klik op de getallen onder **Adds**, **Updates** en **Deletes** om exact te verifiëren welke objecten naar `contoso.onmicrosoft.com` zijn gesynchroniseerd of uitgefilterd.
