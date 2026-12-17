---
id: win-app-edge-enterprise-policies-edge-policy
title: Toegepaste beleidsregels in Microsoft Edge controleren via edge://policy en extensies beheren
category: windows
subcategory: Apparaatbeheer en Intune
description: Controleer welke beleidsregels daadwerkelijk actief zijn in Microsoft Edge via edge://policy en beheer browserextensies centraal met toegestane, geblokkeerde en afgedwongen lijsten.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Microsoft Edge, PowerShell, Register]
tags: [microsoft edge, edge policy, extensies, gpo, intune, browserbeheer, register, allowlist, blocklist, clientbeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-client-edge-enterprise-profielen-synchronisatie, win-app-edge-ie-mode-legacy-sites, win-app-webview2-runtime-belang-herstel]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In zakelijke omgevingen worden instellingen voor Microsoft Edge uitgerold via Groepsbeleid (GPO), Microsoft Intune of de Microsoft Edge Management Service. Wanneer een gebruiker toch een ongewenste extensie kan installeren of een startpagina niet doorkomt, moet je vaststellen welk beleid daadwerkelijk op de client landt en welke bron voorrang krijgt. Met `edge://policy` en een korte registercontrole zie je direct de actieve waarden, conflicten en extensieregels.

## Belangrijkste onderdelen en extensiebeleid

Microsoft Edge leest beleidsregels uit het Windows-register (`HKLM` heeft voorrang boven `HKCU`) en uit cloudbeleid. Voor extensies zijn drie registerbeleidsregels het belangrijkst.

| Onderdeel of beleid | Locatie of waarde | Functie |
| --- | --- | --- |
| `edge://policy` | Interne Edge-pagina | Toont alle actieve beleidsregels, status (`OK`, `Conflict`, `Error`), bron en niveau |
| `ExtensionInstallBlocklist` | `*` (REG_SZ in subsleutel) | Blokkeert standaard alle extensies behalve expliciet toegestane ID's |
| `ExtensionInstallAllowlist` | Extensie-ID (32 tekens) | Staat specifieke goedgekeurde extensies toe ondanks een algemene blokkade |
| `ExtensionInstallForcelist` | `<ID>;<update_url>` | Installeert vereiste bedrijfs-extensies stil en voorkomt verwijdering door de gebruiker |
| `Level: Mandatory` | Kolom in `edge://policy` | Gebruiker kan de instelling niet zelf wijzigen in de browser |
| `Level: Recommended` | Kolom in `edge://policy` | Standaardwaarde die de gebruiker later nog mag aanpassen |

## Stappenplan en commando's

1. Open Microsoft Edge op de client en navigeer naar `edge://policy`.
2. Klik op **Beleid opnieuw laden** (`Reload policies`) om de nieuwste GPO- of Intune-wijzigingen direct in te lezen zonder Edge te herstarten.
3. Controleer de kolom **Status** op meldingen zoals `Conflict` of `Error` en klik indien nodig op **Exporteren naar JSON** voor documentatie in een ticket.

Controleer via PowerShell welke Edge-beleidsregels op machine- en gebruikersniveau in het register staan.

```powershell safe
# Alle Edge-beleidsregels op machineniveau en voor extensies uitlezen
$edgePolicy = "HKLM:\SOFTWARE\Policies\Microsoft\Edge"
if (Test-Path $edgePolicy) {
    Get-ItemProperty -Path $edgePolicy | Select-Object * -ExcludeProperty PSPath, PSParentPath, PSChildName, PSDrive, PSProvider
    Get-ChildItem -Path $edgePolicy | ForEach-Object {
        Write-Host "`n[$($_.PSChildName)]"
        Get-ItemProperty -Path $_.PSPath | Select-Object * -ExcludeProperty PSPath, PSParentPath, PSChildName, PSDrive, PSProvider
    }
}
```

Voor het testen op een losse beheer-pc kun je een basis-extensiebeleid lokaal in het register zetten (in productie rol je dit uit via GPO of Intune).

```powershell change admin
# Alle extensies blokkeren behalve expliciet toegestane ID's
$blockPath = "HKLM:\SOFTWARE\Policies\Microsoft\Edge\ExtensionInstallBlocklist"
$allowPath = "HKLM:\SOFTWARE\Policies\Microsoft\Edge\ExtensionInstallAllowlist"

New-Item -Path $blockPath -Force | Out-Null
New-ItemProperty -Path $blockPath -Name "1" -Value "*" -PropertyType String -Force | Out-Null

New-Item -Path $allowPath -Force | Out-Null
New-ItemProperty -Path $allowPath -Name "1" -Value "ghbmnnjooekpmoecnnnilnnbdlolhkhi" -PropertyType String -Force | Out-Null
```

## Voorbeeld

Uitvoer van het PowerShell-controlecommando op een beheerde Windows 11-client met actief extensiebeleid:

```text output
HomepageLocation      : https://intranet.bedrijf.nl
RestoreOnStartup      : 4

[ExtensionInstallBlocklist]
1 : *

[ExtensionInstallAllowlist]
1 : ghbmnnjooekpmoecnnnilnnbdlolhkhi

[ExtensionInstallForcelist]
1 : odfafepnkmbhccpbejgmiehpchacaeak;https://edge.microsoft.com/extensionwebstorebase/v1/crx
```

## Veelvoorkomende fouten

- **Verkeerde update-URL bij `ExtensionInstallForcelist`**: voor extensies uit de Microsoft Edge Add-ons Store gebruik je `https://edge.microsoft.com/extensionwebstorebase/v1/crx`; een Chrome Web Store-URL werkt alleen als het ID ook daar bestaat en bereikbaar is.
- **Conflict tussen GPO en Intune**: wanneer zowel Active Directory GPO als Intune hetzelfde beleid pusht, toont `edge://policy` de status `Conflict`. Besluit op één beheerbron per beleidsinstelling.
- **Alleen op HKCU getest terwijl HKLM actief is**: machineniveau (`HKLM`) overschrijft standaard gebruikersniveau (`HKCU`). Controleer altijd beide registerpaden.
- **Vergeten beleid te herladen**: wijzigingen in het register worden pas zichtbaar na **Beleid opnieuw laden** op `edge://policy` of een volledige herstart van alle `msedge.exe`-processen.

## Controle achteraf

Open `edge://extensions` om te bevestigen dat afgedwongen extensies het label **Geïnstalleerd door uw organisatie** hebben en niet verwijderd kunnen worden. Controleer daarnaast op `edge://policy` dat bij elke extensieregel de status `OK` staat.

---
id: win-app-edge-ie-mode-legacy-sites
title: Internet Explorer-modus (IE Mode) in Microsoft Edge configureren voor legacy bedrijfsapplicaties
category: windows
subcategory: Apparaatbeheer en Intune
description: Configureer Microsoft Edge Internet Explorer-modus met een Enterprise Mode Site List XML zodat verouderde webapplicaties met ActiveX of IE11-afhankelijkheden blijven werken.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Microsoft Edge, XML, PowerShell]
tags: [ie mode, internet explorer, microsoft edge, site list, xml, legacy apps, activex, compatibiliteit, enterprise, intranet]
wp: [B1-K1-W3, P2-K2-W1]
related: [win-app-edge-enterprise-policies-edge-policy, windows-client-edge-enterprise-profielen-synchronisatie, windows-oude-app-compatibiliteit-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Hoewel de losse Internet Explorer 11-browser niet meer wordt ondersteund in Windows 10 en 11, draaien veel organisaties nog oudere intranetportalen, ERP-modules of camera-interfaces die afhankelijk zijn van de Trident-engine (MSHTML) of ActiveX. Met Internet Explorer-modus (IE Mode) in Microsoft Edge open je uitsluitend vooraf gedefinieerde URL's automatisch in een IE-tabblad binnen Edge, terwijl al het overige verkeer veilig in moderne Chromium-modus blijft draaien.

## Belangrijkste beleidsregels en XML-elementen

Voor een stabiele zakelijke uitrol combineer je twee Edge-beleidsregels met een centraal gehoste Enterprise Mode Site List (v2 XML).

| Onderdeel | Waarde of element | Functie |
| --- | --- | --- |
| `InternetExplorerIntegrationLevel` | `1` (DWORD) | Schakelt IE Mode in voor Microsoft Edge |
| `InternetExplorerIntegrationSiteList` | URL of bestandspad | Verwijst naar het XML-bestand met legacy-URL's (HTTPS, netwerkshare of lokaal pad) |
| `InternetExplorerIntegrationReloadInIEModeAllowed` | `1` (DWORD) | Optioneel: laat gebruikers handmatig een tabblad herladen in IE Mode |
| `<site-list version="1">` | XML-hoofdelement | Versienummer dat je bij elke wijziging met 1 verhoogt zodat clients verversen |
| `<open-in>IE11</open-in>` | XML-subelement | Dwingt af dat de opgegeven URL in IE Mode binnen Edge opent |
| `edge://compat/enterprise` | Diagnostische pagina | Toont de geladen XML-versie, sitelijst en knop om direct te verversen |

## Stappenplan en commando's

Maak eerst een geldige Enterprise Mode Site List v2 XML aan (bijvoorbeeld op een interne webserver of in `C:\ProgramData\Edge\sitelist.xml` voor tests).

```text
<site-list version="3">
  <created-by>
    <tool>EnterpriseSitelistManager</tool>
    <version>12.0.0.0</version>
    <date-created>20261215.090000</date-created>
  </created-by>
  <site url="legacy-erp.intranet.local">
    <compat-mode>Default</compat-mode>
    <open-in>IE11</open-in>
  </site>
  <site url="archief.intranet.local/rapporten">
    <compat-mode>IE8Enterprise</compat-mode>
    <open-in>IE11</open-in>
  </site>
</site-list>
```

Configureer het Edge-beleid op een testwerkstation via PowerShell (in productie zet je deze instellingen via GPO of Intune Settings Catalog).

```powershell change admin
# Edge IE Mode activeren en verwijzen naar de Site List XML
$edgeReg = "HKLM:\SOFTWARE\Policies\Microsoft\Edge"
New-Item -Path $edgeReg -Force | Out-Null

New-ItemProperty -Path $edgeReg -Name "InternetExplorerIntegrationLevel" -Value 1 -PropertyType DWord -Force | Out-Null
New-ItemProperty -Path $edgeReg -Name "InternetExplorerIntegrationSiteList" -Value "file:///C:/ProgramData/Edge/sitelist.xml" -PropertyType String -Force | Out-Null
```

Valideer vanaf de client of de XML bereikbaar en syntactisch geldig is voordat je de browser test.

```powershell safe
# Controleren of het XML-bestand geldig is en welke URL's erin staan
[xml]$sitelist = Get-Content -Path "C:\ProgramData\Edge\sitelist.xml"
Write-Host "Site List versie: $($sitelist.'site-list'.version)"
$sitelist.'site-list'.site | Select-Object url, @{Name="OpenIn"; Expression={$_.'open-in'}}, @{Name="CompatMode"; Expression={$_.'compat-mode'}}
```

## Voorbeeld

Uitvoer van het PowerShell-validatiescript voor de sitelijst:

```text output
Site List versie: 3

url                              OpenIn CompatMode
---                              ------ ----------
legacy-erp.intranet.local        IE11   Default
archief.intranet.local/rapporten IE11   IE8Enterprise
```

## Veelvoorkomende fouten

- **Versienummer in de XML niet verhoogd**: Edge vergelijkt het attribuut `version` in `<site-list>`. Als je URL's toevoegt zonder het versienummer te verhogen, negeren clients het aangepaste bestand.
- **Protocol (`https://`) opgenomen in het `url`-attribuut**: gebruik in v2 XML alleen het domein en optioneel pad (zoals `legacy-erp.intranet.local`), zonder `http://` of `https://`.
- **Inlog-redirect niet opgenomen als neutrale site**: wanneer een legacy-app doorverwijst naar een moderne SSO-pagina (zoals Microsoft Entra ID), moet je die SSO-URL niet in IE Mode zetten maar als `<open-in>None</open-in>` configureren om inloglussen te voorkomen.
- **Lokaal bestandspad zonder `file:///`**: een lokaal XML-pad werkt het betrouwbaarst met de notatie `file:///C:/ProgramData/Edge/sitelist.xml` of via HTTPS op een interne server.

## Controle achteraf

Open `edge://compat/enterprise` in Microsoft Edge, klik op **Force update** en controleer dat het juiste versienummer en alle URL's verschijnen. Navigeer daarna naar de legacy-URL en bevestig dat het Internet Explorer-icoon links in de adresbalk verschijnt.

---
id: win-app-office-odt-deployment-tool-xml
title: Microsoft 365 Apps gestandaardiseerd installeren en updaten met de Office Deployment Tool (ODT)
category: windows
subcategory: Apparaatbeheer en Intune
description: Installeer en configureer Microsoft 365 Apps volledig stil en uniform op Windows-clients met de Office Deployment Tool en een aangepast configuratie-XML-bestand.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Microsoft 365, ODT, XML, CMD]
tags: [office deployment tool, odt, microsoft 365, click-to-run, xml, uitrol, installatie, updatekanaal, setup.exe, werkplekbeheer]
wp: [B1-K1-W3, B1-K1-W1]
related: [win-app-office-click-to-run-reparatie-cli, windows-winget-apps-veilig-beheren, windows-winget-export-import-werkplek-inrichten]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Handmatige installaties van Microsoft 365 via het webportaal leiden al snel tot verschillen in architectuur (32-bits versus 64-bits), taalpakketten, meegeleverde apps en updatekanalen. Met de Office Deployment Tool (ODT) leg je de volledige installatie vast in één XML-bestand. Daarmee installeer je Microsoft 365 Apps stil op nieuwe werkstations, sluit je overbodige onderdelen uit en dwing je het juiste updatekanaal af.

## Belangrijkste XML-elementen en updatekanalen

De ODT bestaat uit `setup.exe` en een zelf samengesteld XML-bestand (ook te genereren via de Microsoft 365 Apps Admin Center-configurator op `config.office.com`).

| Element of parameter | Voorbeeldwaarde | Functie |
| --- | --- | --- |
| `OfficeClientEdition` | `64` | Kiest voor 64-bits Microsoft 365 Apps (aanbevolen standaard) |
| `Channel` | `MonthlyEnterprise` | Bepaalt het updatekanaal (`Current`, `MonthlyEnterprise`, `SemiAnnual`) |
| `Product ID` | `O365ProPlusRetail` | Productlicentie voor Microsoft 365 Apps for Enterprise |
| `Language ID` | `nl-nl` of `MatchOS` | Installeert de Nederlandse taal of volgt de Windows-taal |
| `ExcludeApp ID` | `Access`, `Publisher` | Sluit specifieke Office-applicaties uit van installatie |
| `Display Level` | `None` | Voert de installatie volledig stil uit zonder vensters voor de gebruiker |
| `SharedComputerLicensing` | `1` of `0` | Zet op `1` voor gedeelde pc's, RDS of Azure Virtual Desktop |

## Stappenplan en commando's

Maak een werkmap aan (bijvoorbeeld `C:\Deploy\M365`) met daarin `setup.exe` uit de Office Deployment Tool en het bestand `configuration.xml`.

```text
<Configuration>
  <Add OfficeClientEdition="64" Channel="MonthlyEnterprise">
    <Product ID="O365ProPlusRetail">
      <Language ID="nl-nl" />
      <Language ID="en-us" />
      <ExcludeApp ID="Groove" />
      <ExcludeApp ID="Lync" />
      <ExcludeApp ID="Publisher" />
    </Product>
  </Add>
  <Updates Enabled="TRUE" />
  <RemoveMSI />
  <Display Level="None" AcceptEULA="TRUE" />
  <Property Name="AUTOACTIVATE" Value="1" />
  <Property Name="FORCEAPPSHUTDOWN" Value="TRUE" />
  <Property Name="SharedComputerLicensing" Value="0" />
</Configuration>
```

Download eventueel eerst de installatiebronnen voor offline of snelle uitrol, en voer daarna de stille installatie uit vanuit een verhoogde opdrachtprompt.

```cmd admin
cd /d C:\Deploy\M365

REM Optioneel: bronbestanden vooraf downloaden voor hergebruik op meerdere pc's
setup.exe /download configuration.xml

REM Microsoft 365 Apps stil installeren volgens de XML-configuratie
setup.exe /configure configuration.xml
```

Controleer na afloop via PowerShell welke versie, architectuur en updatekanaal op het werkstation zijn geregistreerd.

```powershell safe
# Geïnstalleerde Click-to-Run configuratie en versie controleren
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Office\ClickToRun\Configuration" |
    Select-Object ProductReleaseIds, Platform, VersionToReport, CDNBaseUrl, ClientCulture
```

## Voorbeeld

Uitvoer van het PowerShell-verificatiecommando na een geslaagde ODT-installatie:

```text output
ProductReleaseIds : O365ProPlusRetail
Platform          : x64
VersionToReport   : 16.0.17928.20286
CDNBaseUrl        : http://officecdn.microsoft.com/pr/55336b82-a18d-4dd6-b5f6-9e5095c314a6
ClientCulture     : nl-nl
```

De GUID `55336b82-a18d-4dd6-b5f6-9e5095c314a6` in `CDNBaseUrl` bevestigt dat het werkstation op het **Monthly Enterprise Channel** staat.

## Veelvoorkomende fouten

- **Foutcode `0-2031 (17004)` door XML-syntaxfout**: een verkeerd gespelde tag of niet-bestaand `ExcludeApp ID` laat `setup.exe` direct afbreken. Controleer de logbestanden in `C:\Windows\Temp` of `%TEMP%`.
- **Conflicterende oude MSI-versie van Office**: zonder `<RemoveMSI />` in de XML weigert Click-to-Run te installeren naast een oude MSI-installatie van Office 2016 of Visio.
- **Verkeerde 32-bits/64-bits mix met Visio of Project**: alle Click-to-Run-producten op dezelfde client moeten dezelfde architectuur delen. Installeer Visio of Project dus ook als 64-bits.
- **Gebruiker heeft Office-apps open tijdens uitrol**: zonder `FORCEAPPSHUTDOWN="TRUE"` blijft de installatie wachten of mislukt de aanpassing van bestaande apps.

## Controle achteraf

Start Word of Excel, ga naar **Bestand > Account** en controleer onder **Info over Word** of het juiste updatekanaal, de 64-bits architectuur en het verwachte versienummer worden weergegeven.

---
id: win-app-office-click-to-run-reparatie-cli
title: Snelle en online reparatie van Microsoft 365 Apps (Click-to-Run) en kanaalwissel via OfficeC2RClient
category: windows
subcategory: Diagnostiek en Herstel
description: Herstel vastlopende Microsoft 365-apps en wissel het updatekanaal vanaf de opdrachtregel met OfficeClickToRun.exe en OfficeC2RClient.exe zonder handmatige klikstappen.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Microsoft 365, CMD, PowerShell]
tags: [click-to-run, officec2rclient, microsoft 365, reparatie, quick repair, online repair, updatekanaal, troubleshooting, office, cli]
wp: [B1-K2-W2, P2-K1-W2]
related: [win-app-office-odt-deployment-tool-xml, windows-app-repareren-resetten-keuze, win-app-webview2-runtime-belang-herstel]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer Outlook, Word of Excel plotseling crasht, invoegtoepassingen niet meer laden of een update blijft hangen, is een Click-to-Run-reparatie vaak de snelste oplossing. In plaats van gebruikers telefonisch door het Configuratiescherm te loodsen, start je als beheerder een stille **Snelle reparatie** (`QuickRepair`), een **Online reparatie** (`FullRepair`), een geforceerde update of een kanaalwissel rechtstreeks vanaf de opdrachtregel.

## Verschil tussen Snelle reparatie, Online reparatie en OfficeC2RClient

Beide beheertools staan standaard in `C:\Program Files\Common Files\microsoft shared\ClickToRun\`.

| Actie | Tool en parameter | Impact en gebruiksscenario |
| --- | --- | --- |
| Snelle reparatie | `OfficeClickToRun.exe ... RepairType=QuickRepair` | Offline, duurt 2 tot 5 minuten; vervangt beschadigde bestanden uit de lokale cache |
| Online reparatie | `OfficeClickToRun.exe ... RepairType=FullRepair` | Vereist internet, duurt 10 tot 25 minuten; downloadt en herinstalleert alle programmabestanden |
| Update forceren | `OfficeC2RClient.exe /update user` | Haalt direct de nieuwste build binnen binnen het ingestelde updatekanaal |
| Kanaal wisselen | `OfficeC2RClient.exe /changesetting Channel=...` | Wijzigt het updatekanaal (bijv. `MonthlyEnterprise` of `Current`) vóór een update |
| Service controleren | `ClickToRunSvc` | Achtergrondservice die alle reparaties, streaming en updates aanstuurt |

## Stappenplan en commando's

Controleer eerst of de Click-to-Run-service actief is en welke taal en architectuur geïnstalleerd zijn.

```powershell safe
# Status van de Office Click-to-Run-service en huidige instellingen controleren
Get-Service -Name ClickToRunSvc | Select-Object Name, Status, StartType
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Office\ClickToRun\Configuration" |
    Select-Object Platform, ClientCulture, VersionToReport, UpdateChannel
```

Start een stille Snelle reparatie (vervang `QuickRepair` door `FullRepair` als de snelle variant het probleem niet oplost). Sluit vooraf alle Office-applicaties.

```cmd admin
REM Snelle reparatie op de achtergrond (64-bits, Nederlands)
"C:\Program Files\Common Files\microsoft shared\ClickToRun\OfficeClickToRun.exe" scenario=Repair platform=x64 culture=nl-nl RepairType=QuickRepair DisplayLevel=False

REM Volledige online reparatie bij hardnekkige beschadiging
"C:\Program Files\Common Files\microsoft shared\ClickToRun\OfficeClickToRun.exe" scenario=Repair platform=x64 culture=nl-nl RepairType=FullRepair DisplayLevel=False
```

Gebruik `OfficeC2RClient.exe` om het updatekanaal aan te passen en direct bij te werken naar de bijbehorende build.

```cmd admin
REM Kanaal wijzigen naar Monthly Enterprise Channel en direct updaten
"C:\Program Files\Common Files\microsoft shared\ClickToRun\OfficeC2RClient.exe" /changesetting Channel=MonthlyEnterprise
"C:\Program Files\Common Files\microsoft shared\ClickToRun\OfficeC2RClient.exe" /update user displaylevel=false forceappshutdown=true
```

## Voorbeeld

Uitvoer van de controle vooraf op een werkstation met een achterlopende Office-build:

```text output
Name          Status  StartType
----          ------  ---------
ClickToRunSvc Running Automatic

Platform        : x64
ClientCulture   : nl-nl
VersionToReport : 16.0.17531.20152
UpdateChannel   : http://officecdn.microsoft.com/pr/7ffbc6bf-bc32-4f92-8982-f9dd17fd3114
```

## Veelvoorkomende fouten

- **Verkeerde `platform`- of `culture`-parameter**: als een client 32-bits Office (`x86`) of Engels (`en-us`) draait terwijl je `platform=x64 culture=nl-nl` opgeeft, breekt de reparatie stil af. Controleer altijd eerst het register.
- **GPO of Intune overschrijft kanaalwissel**: als het updatekanaal via beleid (`HKLM:\SOFTWARE\Policies\Microsoft\Office\16.0\Common\OfficeUpdate`) is vastgezet, wordt een lokale `/changesetting`-wijziging bij de volgende beleidscyclus teruggedraaid.
- **Online reparatie op een trage VPN-verbinding**: `FullRepair` downloadt meerdere gigabytes vanaf het Microsoft CDN. Zorg voor een stabiele verbinding zonder proxy-time-out.
- **Service `ClickToRunSvc` staat uitgeschakeld**: zonder deze service starten noch reparaties noch Office-apps zelf. Zet de opstartmodus terug op `Automatic` en start de service.

## Controle achteraf

Controleer na het voltooien van het commando opnieuw `VersionToReport` in `HKLM:\SOFTWARE\Microsoft\Office\ClickToRun\Configuration` en open de probleem-applicatie (zoals Outlook of Excel) om te bevestigen dat de crash of foutmelding verdwenen is.

---
id: win-app-msiexec-logging-transform-mst
title: MSI-installaties op clients debuggen met verbose logging (/l*v) en transformbestanden (.mst)
category: windows
subcategory: Windows 11 Beheer
description: Analyseer mislukte MSI-installaties gericht met msiexec verbose logging (/l*v), interpreteer veelvoorkomende exitcodes en pas standaardinstellingen aan met MST-transformbestanden.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, Windows Installer, CMD, PowerShell]
tags: [msiexec, msi, mst, transform, verbose logging, exitcode 1603, windows installer, troubleshooting, deployment, return value 3]
wp: [B1-K2-W2, P2-K1-W2]
related: [win-app-windows-installer-cache-opruimen, windows-powershell-get-package-software-inventaris, windows-winget-apps-veilig-beheren]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zakelijke software wordt op Windows-clients vaak uitgerold als `.msi`-pakket, al dan niet aangevuld met een `.mst`-transformbestand voor licentiesleutels of bedrijfsinstellingen. Wanneer een stille installatie faalt met een algemene melding zoals foutcode `1603`, geeft de grafische interface nauwelijks informatie. Met verbose logging (`/l*v`) van `msiexec.exe` en gerichte PowerShell-filtering op `Return value 3` vind je binnen enkele minuten de exacte oorzaak.

## Belangrijkste schakelopties en MSI-exitcodes

Met de juiste schakelopties voor `msiexec.exe` combineer je stille installatie, transformbestanden en volledige foutregistratie.

| Parameter of code | Betekenis | Praktische toepassing |
| --- | --- | --- |
| `/i <pad.msi>` | Installeren | Start een nieuwe installatie of herconfiguratie van het MSI-pakket |
| `/x <pad.msi of GUID>` | Verwijderen | Deïnstalleert het pakket op basis van bestand of ProductCode-GUID |
| `/qn /norestart` | Volledig stil, geen herstart | Standaard voor Intune, MECM en geautomatiseerde scripts |
| `/l*v "<logpad>"` | Verbose logging | Logt alle acties, eigenschappen en fouten naar een tekstbestand |
| `TRANSFORMS="<pad.mst>"` | Transformbestand toepassen | Overschrijft standaardwaarden in de MSI-database zonder de MSI zelf te wijzigen |
| Exitcode `0` / `3010` | Geslaagd / Herstart vereist | Installatie voltooid; bij `3010` is een herstart nodig voor vergrendelde bestanden |
| Exitcode `1603` / `1618` | Fatale fout / Andere installatie actief | `1603` vereist loganalyse; `1618` betekent wachten tot de lopende MSI klaar is |

## Stappenplan en commando's

Voer de MSI-installatie opnieuw uit met verbose logging en het bijbehorende `.mst`-bestand vanuit een verhoogde opdrachtprompt.

```cmd admin
REM MSI stil installeren met MST-transform en uitgebreid logbestand
msiexec.exe /i "C:\Deploy\BedrijfsApp.msi" TRANSFORMS="C:\Deploy\BedrijfsApp-NL.mst" /qn /norestart /l*v "C:\Temp\BedrijfsApp-install.log"
echo Exitcode: %ERRORLEVEL%
```

Doorzoek het logbestand met PowerShell op `Return value 3`. In Windows Installer-logs staat de eigenlijke foutoorzaak vrijwel altijd in de 10 tot 20 regels direct boven `Return value 3`.

```powershell safe
# De foutlocatie en omliggende context uit een groot MSI-logbestand filteren
Select-String -Path "C:\Temp\BedrijfsApp-install.log" -Pattern "Return value 3" -Context 12, 2
```

Wil je tijdelijk voor alle MSI-installaties op een probleemclient automatisch verbose logs laten aanmaken in `%TEMP%`, schakel dan het Windows Installer-logbeleid in.

```powershell change admin
# Globale MSI-logging inschakelen (verwijder de waarde na troubleshooting)
$instPol = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\Installer"
New-Item -Path $instPol -Force | Out-Null
New-ItemProperty -Path $instPol -Name "Logging" -Value "voicewarmupx" -PropertyType String -Force | Out-Null
```

## Voorbeeld

Uitvoer van `Select-String` op een mislukte MSI-installatie met exitcode `1603`:

```text output
  C:\Temp\BedrijfsApp-install.log:1482: MSI (s) (4C:A0) [10:14:22:118]: Executing op: CustomActionSchedule(Action=RegisterService,ActionType=3073,...)
  C:\Temp\BedrijfsApp-install.log:1485: CustomAction RegisterService returned actual error code 1603 (note this may not be 100% accurate if translation happened inside sandbox)
  C:\Temp\BedrijfsApp-install.log:1486: Error 1920. Service 'BedrijfsApp Agent' (BedrijfsAgent) failed to start. Verify that you have sufficient privileges to start system services.
> C:\Temp\BedrijfsApp-install.log:1488: Action ended 10:14:25: InstallFinalize. Return value 3.
  C:\Temp\BedrijfsApp-install.log:1489: MSI (s) (4C:A0) [10:14:25:012]: User policy value 'DisableRollback' is 0
```

Hier blijkt direct uit regel 1486 dat fout `1603` werd veroorzaakt door `Error 1920` bij het starten van de service.

## Veelvoorkomende fouten

- **Zoeken op `error` in plaats van `Return value 3`**: een normaal MSI-log bevat tientallen onschuldige vermeldingen van het woord `error` (zoals eigenschapsnamen). Begin altijd bij `Return value 3`.
- **Relatief pad naar het `.mst`-bestand bij uitrol als SYSTEM**: als de werkmap niet gelijk is aan de map van de MSI, vindt `msiexec` het `.mst`-bestand niet (foutcode `1624`). Gebruik altijd een volledig pad of `%~dp0`.
- **Globale MSI-logging vergeten uit te zetten**: met `voicewarmupx` aangestipt vult `%TEMP%` zich bij elke update met grote `MSI*.LOG`-bestanden. Verwijder de registerwaarde zodra het onderzoek klaar is.
- **Lopend Windows Update- of Intune-proces veroorzaakt `1618`**: er kan maar één MSI-transactie tegelijk lopen via de `msiserver`-service.

## Controle achteraf

Controleer dat `msiexec.exe` eindigt met exitcode `0` of `3010`, en verifieer de registratie van het pakket met `Get-ItemProperty HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\* | Where-Object DisplayName -like "*BedrijfsApp*"`.

---
id: win-app-vc-redist-dotnet-runtimes-client
title: Visual C++ Redistributables en .NET Desktop Runtimes inventariseren en bijwerken op werkstations
category: windows
subcategory: Windows 11 Beheer
description: Inventariseer geïnstalleerde Visual C++ Redistributables en .NET Desktop Runtimes op Windows-werkstations en werk verouderde of ontbrekende versies veilig bij via winget.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Winget, .NET]
tags: [vc redist, visual c++, dotnet, runtime, winget, inventarisatie, werkplekbeheer, x86, x64, dll]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-powershell-get-package-software-inventaris, windows-winget-apps-veilig-beheren, win-app-webview2-runtime-belang-herstel]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel zakelijke Windows-applicaties weigeren te starten met meldingen zoals `VCRUNTIME140.dll was not found` of een prompt om `.NET Desktop Runtime` te installeren. Bovendien markeren kwetsbaarheidsscanners verouderde versies van Visual C++ Redistributable en `.NET Runtime` als veiligheidsrisico. Met PowerShell en `winget` breng je alle geïnstalleerde runtimes snel in kaart en werk je ze uniform bij.

## Belangrijkste runtime-pakketten en aandachtspunten

Op een 64-bits Windows-client draaien vaak zowel 32-bits als 64-bits programma's. Houd rekening met het verschil in architectuur en versiebeheer tussen beide runtime-families.

| Runtime | Architectuur | Belangrijke eigenschap |
| --- | --- | --- |
| Visual C++ 2015-2022 Redistributable | `x64` én `x86` | Eén gecombineerde reeks vervangt 2015, 2017, 2019 en 2022; oudere 2013/2012 blijven los naast elkaar bestaan |
| .NET Desktop Runtime (bijv. 8.0) | `x64` en optioneel `x86` | Nodig voor moderne WPF- en Windows Forms-apps; omvat de basis .NET Runtime |
| .NET Framework 4.8 / 4.8.1 | Onderdeel van Windows | Wordt bijgewerkt via Windows Update, niet via losse `.NET Desktop Runtime`-installers |
| `dotnet --list-runtimes` | CLI-commando | Toont alle geïnstalleerde moderne .NET-runtimes per hoofdversie en patchniveau |

## Stappenplan en commando's

Inventariseer eerst alle geïnstalleerde Visual C++ Redistributables (zowel 64-bits als 32-bits) en de aanwezige .NET-runtimes.

```powershell safe
# Alle Visual C++ Redistributables uit 64-bits en 32-bits registerpaden ophalen
$paden = @(
    "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*",
    "HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*"
)

Get-ItemProperty -Path $paden -ErrorAction SilentlyContinue |
    Where-Object { $_.DisplayName -like "*Visual C++*Redistributable*" } |
    Select-Object DisplayName, DisplayVersion |
    Sort-Object DisplayName -Unique |
    Format-Table -AutoSize

# Geïnstalleerde moderne .NET Runtimes tonen (indien dotnet.exe aanwezig is)
if (Get-Command dotnet -ErrorAction SilentlyContinue) {
    dotnet --list-runtimes
}
```

Installeer of werk de actuele Visual C++ 2015-2022 Redistributables (beide architecturen) en .NET Desktop Runtime 8 stil bij met `winget`.

```powershell change admin
# Visual C++ 2015-2022 x64 en x86 bijwerken of installeren
winget install --id Microsoft.VCRedist.2015+.x64 --silent --accept-package-agreements --accept-source-agreements
winget install --id Microsoft.VCRedist.2015+.x86 --silent --accept-package-agreements --accept-source-agreements

# .NET Desktop Runtime 8 (LTS) bijwerken of installeren
winget install --id Microsoft.DotNet.DesktopRuntime.8 --silent --accept-package-agreements --accept-source-agreements
```

## Voorbeeld

Uitvoer van het inventarisatiescript op een Windows 11-werkstation:

```text output
DisplayName                                               DisplayVersion
-----------                                               --------------
Microsoft Visual C++ 2015-2022 Redistributable (x64)      14.40.33816.0
Microsoft Visual C++ 2015-2022 Redistributable (x86)      14.40.33816.0

Microsoft.NETCore.App 8.0.10 [C:\Program Files\dotnet\shared\Microsoft.NETCore.App]
Microsoft.WindowsDesktop.App 8.0.10 [C:\Program Files\dotnet\shared\Microsoft.WindowsDesktop.App]
```

## Veelvoorkomende fouten

- **Alleen de x64-versie van Visual C++ installeren**: veel zakelijke clients draaien nog 32-bits hulpprogramma's of add-ins die specifiek de `x86`-versie van `VCRUNTIME140.dll` vereisen. Installeer vrijwel altijd zowel `x64` als `x86`.
- **Verwachten dat .NET 8 automatisch .NET 6-apps draait**: een applicatie die zonder roll-forward voor `.NET 6` is gebouwd, blijft om `.NET 6` vragen. Verwijder oudere hoofdversies pas nadat je zeker weet dat geen enkele app ze nog gebruikt.
- **Alleen `Microsoft.DotNet.Runtime.8` installeren voor GUI-apps**: voor desktopapplicaties met grafische interface heb je `Microsoft.DotNet.DesktopRuntime.8` nodig, niet alleen de basisruntime.
- **Oude patchversies blijven zichtbaar na een update**: bij .NET blijven oudere minor/patchversies soms achter als ze ooit via een MSI-bundel zijn geïnstalleerd; verwijder EOL-versies gericht via Apps of `winget uninstall`.

## Controle achteraf

Voer het PowerShell-inventarisatiescript en `dotnet --list-runtimes` opnieuw uit om te bevestigen dat de nieuwste versienummers actief zijn, en start de eerder falende applicatie om te testen dat de DLL- of runtime-melding verdwenen is.

---
id: win-app-webview2-runtime-belang-herstel
title: Microsoft Edge WebView2 Runtime: waarom Teams, nieuwe Outlook en widgets ervan afhankelijk zijn
category: windows
subcategory: Diagnostiek en Herstel
description: Begrijp de rol van de Microsoft Edge WebView2 Runtime op Windows-clients, controleer de geïnstalleerde versie in het register en herstel witte schermen of opstartfouten.
kind: troubleshooting
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Microsoft Edge, WebView2, PowerShell]
tags: [webview2, microsoft edge, teams, nieuwe outlook, widgets, runtime, troubleshooting, witte schermen, winget, herstel]
wp: [B1-K2-W2, P2-K1-W2]
related: [win-app-edge-enterprise-policies-edge-policy, win-app-office-click-to-run-reparatie-cli, windows-app-repareren-resetten-keuze]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Microsoft Edge WebView2 Runtime is een onzichtbare maar cruciale bouwsteen op moderne Windows 10- en 11-werkstations. Steeds meer kernapplicaties — waaronder de nieuwe Microsoft Teams, de nieuwe Outlook voor Windows, Microsoft 365-invoegtoepassingen, Power BI Desktop en Windows 11 Widgets — gebruiken WebView2 om webinterface-onderdelen binnen een native applicatievenster te tonen. Als de runtime beschadigd is of ontbreekt, zie je lege witte vensters, hangende aanmeldschermen of opstartfouten.

## Belangrijkste kenmerken en diagnosepunten

In de standaard **Evergreen**-modus wordt WebView2 Runtime automatisch bijgewerkt via de Microsoft Edge Update-services, los van de gewone Edge-browser.

| Onderdeel | Pad of waarde | Functie |
| --- | --- | --- |
| Evergreen Runtime GUID | `{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}` | Unieke client-ID waarmee WebView2 in het EdgeUpdate-register staat |
| Machineniveau registerpad | `HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-...}` | Toont versie (`pv`) van de systeembreed geïnstalleerde WebView2 Runtime |
| Gebruikersniveau registerpad | `HKCU:\SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-...}` | Fallback-locatie wanneer WebView2 alleen per gebruiker is geïnstalleerd |
| Edge Update-services | `edgeupdate`, `edgeupdatem` | Zorgen voor automatische beveiligingsupdates van Edge én WebView2 |
| Procesnaam | `msedgewebview2.exe` | Draait als subproces onder Teams, Outlook of Office-apps |

## Stappenplan en commando's

Controleer eerst met PowerShell of WebView2 Runtime op machine- of gebruikersniveau aanwezig is en welke versie draait.

```powershell safe
# Geïnstalleerde WebView2 Runtime-versie controleren (machine en gebruiker)
$guid = "{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"
$paden = @(
    "HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\$guid",
    "HKCU:\SOFTWARE\Microsoft\EdgeUpdate\Clients\$guid"
)

foreach ($pad in $paden) {
    if (Test-Path $pad) {
        $info = Get-ItemProperty -Path $pad
        [PSCustomObject]@{
            Bereik  = if ($pad -like "HKLM*") { "Machine" } else { "Gebruiker" }
            Naam    = $info.name
            Versie  = $info.pv
        }
    }
}

# Status van de Edge Update-services controleren
Get-Service -Name edgeupdate, edgeupdatem -ErrorAction SilentlyContinue | Select-Object Name, Status, StartType
```

Wanneer WebView2 ontbreekt, verouderd blijft of Teams en Outlook lege schermen tonen, herinstalleer of herstel je de Evergreen Runtime stil via `winget`.

```powershell change admin
# Microsoft Edge WebView2 Runtime opnieuw installeren of bijwerken
winget install --id Microsoft.EdgeWebView2Runtime --silent --accept-package-agreements --accept-source-agreements --force
```

Sluit voorafgaand aan een herstelactie eventueel hangende WebView2-processen af (na het sluiten van Teams en Outlook).

```powershell change admin
# Hangende msedgewebview2-processen beëindigen
Get-Process -Name msedgewebview2 -ErrorAction SilentlyContinue | Stop-Process -Force
```

## Voorbeeld

Uitvoer van de versie- en servicecontrole op een gezonde Windows 11-client:

```text output
Bereik  Naam                              Versie
------  ----                              ------
Machine Microsoft Edge WebView2 Runtime   131.0.2903.86

Name        Status  StartType
----        ------  ---------
edgeupdate  Stopped Automatic
edgeupdatem Stopped Manual
```

Dat `edgeupdate` op `Stopped` staat is normaal: de service start op schema of op aanvraag tijdens een updatecontrole.

## Veelvoorkomende fouten

- **WebView2 handmatig verwijderen om schijfruimte te besparen**: het verwijderen van WebView2 breekt vrijwel direct de nieuwe Teams, nieuwe Outlook, Microsoft 365-aanmeldingen en Windows 11 Widgets.
- **Geblokkeerde Edge Update-domeinen op de firewall**: als `msedge.api.cdp.microsoft.com` of de Edge Update-services geblokkeerd zijn, blijft WebView2 op een oude kwetsbare Chromium-build hangen.
- **Corrupt gebruikerscache in plaats van defecte runtime**: als een herinstallatie van WebView2 het witte scherm in Teams of Outlook niet oplost, ligt de oorzaak vaak in de app-specifieke WebView2-cache onder `%LOCALAPPDATA%` en helpt een app-reset.
- **Beveiligingssoftware blokkeert `msedgewebview2.exe`**: te strikte AppLocker- of EDR-regels op `C:\Program Files (x86)\Microsoft\EdgeWebView\Application` zorgen voor stille crashes zonder duidelijke foutmelding.

## Controle achteraf

Controleer opnieuw het versienummer in het register, herstart Teams of de nieuwe Outlook en verifieer in Taakbeheer dat `msedgewebview2.exe` foutloos meedraait onder de applicatie zonder lege vensters.

---
id: win-app-default-apps-dism-export-xml
title: Standaard-appkoppelingen (PDF, browser, mail) exporteren en uitrollen met DISM /Export-DefaultAppAssociations
category: windows
subcategory: Apparaatbeheer en Intune
description: Leg standaardkoppelingen voor bestandstypen en protocollen vast op een referentiewerkstation met DISM en rol het XML-bestand centraal uit via DISM, GPO of Intune.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, DISM, XML, PowerShell]
tags: [dism, default apps, standaardapps, xml, pdf, browser, app associations, gpo, intune, werkplekinrichting]
wp: [B1-K1-W3, B1-K1-W1]
related: [windows-standaardapps-bestandstype-aanpassen, win-app-edge-enterprise-policies-edge-policy, windows-winget-export-import-werkplek-inrichten]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op nieuwe Windows 10- en 11-werkstations openen PDF-bestanden standaard in Microsoft Edge, terwijl een organisatie bijvoorbeeld Adobe Acrobat Reader wil gebruiken of een specifieke standaardbrowser en mailclient wil vastleggen. Omdat Windows gebruikerskeuzes beveiligt met een cryptografische `UserChoice`-hash, werkt rechtstreeks schrijven in het register niet. Met `DISM /Export-DefaultAppAssociations` maak je een ondersteund XML-bestand dat je betrouwbaar kunt uitrollen.

## Belangrijkste onderdelen en uitrolmethoden

De manier waarop je het XML-bestand toepast bepaalt of de instelling alleen voor nieuwe gebruikersprofielen geldt of bij elke aanmelding wordt afgedwongen.

| Methode | Bereik | Gedrag voor gebruikers |
| --- | --- | --- |
| `DISM /Online /Import-DefaultAppAssociations` | Nieuwe profielen op deze pc | Stelt de standaard in bij eerste aanmelding; gebruiker mag daarna zelf wijzigen |
| GPO `DefaultAssociationsConfiguration` | Alle domein- of lokale profielen | Past de XML bij elke aanmelding toe op opgegeven extensies |
| Intune Policy (`ApplicationDefaults`) | Beheerde Entra-clients | Zelfde werking als GPO, maar het XML-bestand wordt Base64-gecodeerd uitgerold |
| `Identifier` en `ProgId` | Attributen in het XML-bestand | Koppelt een extensie (`.pdf`) of protocol (`mailto`) aan de geregistreerde app-ID |

## Stappenplan en commando's

1. Stel op een referentie-werkstation (met exact dezelfde geïnstalleerde apps) de gewenste standaard-apps in via **Instellingen > Apps > Standaard-apps**.
2. Exporteer de huidige koppelingen via een verhoogde opdrachtprompt met DISM.

```cmd admin
REM Huidige standaard-appkoppelingen exporteren naar XML
Dism.exe /Online /Export-DefaultAppAssociations:"C:\Temp\AppAssoc-Volledig.xml"
```

3. Open het geëxporteerde bestand en **verwijder alle regels die je niet centraal wilt beheren**. Bewaar alleen de specifieke extensies en protocollen die je wilt standaardiseren (zoals `.pdf`, `http`, `https` en `mailto`).

```text
<?xml version="1.0" encoding="UTF-8"?>
<DefaultAssociations>
  <Association Identifier=".pdf" ProgId="Acrobat.Document.DC" ApplicationName="Adobe Acrobat" />
  <Association Identifier="http" ProgId="MSEdgeHTM" ApplicationName="Microsoft Edge" />
  <Association Identifier="https" ProgId="MSEdgeHTM" ApplicationName="Microsoft Edge" />
  <Association Identifier="mailto" ProgId="Outlook.URL.mailto.15" ApplicationName="Outlook" />
</DefaultAssociations>
```

4. Importeer het opgeschoonde XML-bestand op een doelsysteem voor nieuwe gebruikersprofielen, of zet het bestand om naar Base64 voor gebruik in Microsoft Intune.

```cmd admin
REM Opgeschoonde XML importeren voor nieuwe gebruikersprofielen op het werkstation
Dism.exe /Online /Import-DefaultAppAssociations:"C:\Temp\AppAssoc-Kort.xml"
```

```powershell safe
# XML-bestand omzetten naar Base64-tekst voor een Intune OMA-URI-beleid
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\Temp\AppAssoc-Kort.xml"))
```

## Voorbeeld

Uitvoer van DISM bij het succesvol importeren van de standaardkoppelingen:

```text output
Deployment Image Servicing and Management tool
Version: 10.0.22621.2792

Image Version: 10.0.22621.4317

The operation completed successfully.
```

## Veelvoorkomende fouten

- **Het volledige geëxporteerde XML-bestand onbewerkt uitrollen**: het volledige exportbestand bevat tientallen systeemkoppelingen die bij Windows-updates kunnen veranderen of ongewenst gebruikersvoorkeuren resetten. Trim het bestand altijd tot alleen de benodigde extensies.
- **Verwachten dat `DISM /Import-DefaultAppAssociations` bestaande gebruikers wijzigt**: het DISM-commando werkt alleen voor nieuw aangemaakte profielen. Voor bestaande profielen moet je de GPO- of Intune-instelling `DefaultAssociationsConfiguration` gebruiken.
- **Doel-applicatie nog niet geïnstalleerd op de client**: als `Acrobat.Document.DC` niet bestaat op het moment van aanmelden, valt Windows terug op de ingebouwde standaard (Microsoft Edge) en toont soms een herstelmelding.
- **Handmatig `ProgId`-namen gokken**: een kleine typfout in `ProgId` maakt de regel ongeldig. Exporteer altijd vanaf een werkende referentie-pc met DISM.

## Controle achteraf

Meld je op het doelsysteem aan met een nieuw testprofiel (of voer `gpupdate /force` uit en meld opnieuw aan bij gebruik van GPO) en controleer via **Instellingen > Apps > Standaard-apps** of `.pdf`, `http` en `mailto` naar de juiste applicaties verwijzen.

---
id: win-app-windows-installer-cache-opruimen
title: Waarom je C:\Windows\Installer nooit handmatig mag legen en hoe je veilig ruimte vrijmaakt
category: windows
subcategory: Opslag en Bestanden
description: Begrijp waarom de verborgen systeemmap C:\Windows\Installer essentieel is voor updates en deïnstallaties en leer welke veilige methoden wél schijfruimte vrijmaken.
kind: concept
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Windows Installer, PowerShell, DISM]
tags: [windows installer, schijfruimte, msi, msp, cache, opslag, winsxs, dism, fout 1612, onderhoud]
wp: [B1-K2-W2, P2-K1-W2]
related: [win-app-msiexec-logging-transform-mst, windows-powershell-get-package-software-inventaris, windows-app-repareren-resetten-keuze]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een systeempartitie (`C:`) bijna vol raakt, tonen schijfanalysetools vaak dat de verborgen map `C:\Windows\Installer` tientallen gigabytes inneemt. De verleiding is groot om de inhoud met `.msi`- en `.msp`-bestanden handmatig te verwijderen. Dat veroorzaakt echter ernstige beheerproblemen bij toekomstige beveiligingsupdates, reparaties en deïnstallaties. In dit artikel lees je waarom de map nodig is en hoe je wél veilig ruimte vrijmaakt.

## Waarom C:\Windows\Installer niet geleegd mag worden

Windows Installer kopieert bij elke MSI-installatie een gestripte versie van het `.msi`-pakket en bij elke patch het volledige `.msp`-bestand naar `C:\Windows\Installer` onder willekeurige hexadecimale namen.

| Gevolg van handmatig verwijderen | Technische oorzaak |
| --- | --- |
| Software kan niet meer worden bijgewerkt | Nieuwe patches (`.msp`) vereisen de originele MSI-database en eerdere basispatches |
| Deïnstallatie faalt met fout `1612` | Windows Installer meldt dat de installatiebron ontbreekt en kan bestanden of registersleutels niet netjes opruimen |
| Reparaties mislukken | Zelfherstel (resiliency) bij ontbrekende DLL's of snelkoppelingen gebruikt de lokale cache |
| Risico op corrupte Office-, SQL- of Visual Studio-installaties | Grote suites bewaren meerdere gekoppelde MSI- en MSP-pakketten in deze map |

## Stappenplan en commando's

Meet eerst veilig hoeveel ruimte `C:\Windows\Installer` werkelijk inneemt en hoeveel bestanden nog actief geregistreerd staan bij Windows Installer.

```powershell safe
# Totale grootte van C:\Windows\Installer berekenen
$map = Get-ChildItem -Path "C:\Windows\Installer" -File -Force -ErrorAction SilentlyContinue |
    Measure-Object -Property Length -Sum

[PSCustomObject]@{
    Map       = "C:\Windows\Installer"
    Bestanden = $map.Count
    GrootteGB = [math]::Round($map.Sum / 1GB, 2)
}
```

Controleer daarna welke bestanden in `C:\Windows\Installer` daadwerkelijk gekoppeld zijn aan geregistreerde producten of patches in het register (alleen-lezen analyse).

```powershell safe
# Geregistreerde LocalPackage-paden vergelijken met bestanden op schijf (alleen-lezen)
$geregistreerd = @()
$geregistreerd += Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Installer\UserData\S-1-5-18\Products\*\InstallProperties" -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty LocalPackage -ErrorAction SilentlyContinue
$geregistreerd += Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Installer\UserData\S-1-5-18\Patches\*" -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty LocalPackage -ErrorAction SilentlyContinue

$set = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
$geregistreerd | Where-Object { $_ } | ForEach-Object { [void]$set.Add($_) }

$weesbestanden = Get-ChildItem -Path "C:\Windows\Installer" -File -Force -Include *.msi, *.msp -ErrorAction SilentlyContinue |
    Where-Object { -not $set.Contains($_.FullName) }

[PSCustomObject]@{
    MogelijkeWeesbestanden = $weesbestanden.Count
    GrootteMB              = [math]::Round((($weesbestanden | Measure-Object Length -Sum).Sum / 1MB), 2)
}
```

Ruim in de praktijk eerst veilige Windows-onderdelen op voordat je überhaupt aan de Installer-map denkt: verwijder ongebruikte software netjes via **Geïnstalleerde apps** en schoning van de Windows Component Store (`WinSxS`).

```cmd admin
REM Verouderde Windows-updatebestanden veilig opruimen via DISM
Dism.exe /Online /Cleanup-Image /StartComponentCleanup
```

## Voorbeeld

Uitvoer van de grootte- en weesbestandenanalyse op een langdurig gebruikt werkstation:

```text output
Map                  Bestanden GrootteGB
---                  --------- ---------
C:\Windows\Installer       342      6.84

MogelijkeWeesbestanden GrootteMB
---------------------- ---------
                     4     18.50
```

In dit voorbeeld is vrijwel de volledige 6,84 GB actief in gebruik door geïnstalleerde software. Slechts 18,5 MB bestaat uit mogelijke weesbestanden; handmatig legen zou hier grote schade veroorzaken voor nauwelijks winst.

## Veelvoorkomende fouten

- **Op basis van bestandsdatum oude `.msi`/`.msp`-bestanden wissen**: een bestand van drie jaar oud kan nog steeds horen bij een actief gebruikt programma dat sindsdien niet opnieuw is geïnstalleerd.
- **Per-user installaties vergeten bij weesbestand-checks**: het bovenstaande script controleert `S-1-5-18` (systeemaccount). Controleer bij twijfel ook andere gebruikers-SID's onder `UserData\` voordat je ooit een bestand verplaatst.
- **Bestanden direct verwijderen zonder tijdelijke back-up**: als je toch bevestigde weesbestanden wilt opruimen, verplaats ze eerst tijdelijk naar een externe of tweede schijf en test updates en deïnstallaties gedurende enkele weken.
- **`C:\Windows\Installer` comprimeren zonder noodzaak**: NTFS-compressie bespaart soms ruimte, maar kan installaties en grote patches merkbaar vertragen.

## Controle achteraf

Controleer de vrije schijfruimte op `C:` met `Get-Volume -DriveLetter C` na het uitvoeren van `StartComponentCleanup` en het netjes deïnstalleren van overbodige pakketten. Verifieer dat Windows Update en een test-reparatie van een MSI-app probleemloos draaien.

---
id: win-app-startup-task-manager-impact-analyse
title: Opstartimpact van apps, geplande taken en services systematisch verlagen zonder functies te breken
category: windows
subcategory: Diagnostiek en Herstel
description: Analyseer trage Windows-aanmeldingen gestructureerd via Taakbeheer, Run-sleutels, geplande taken en services en verlaag de opstartimpact zonder essentiële functies te verstoren.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Taakbeheer]
tags: [opstartimpact, taakbeheer, startup, geplande taken, services, prestaties, logon, boot time, troubleshooting, werkplekbeheer]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-opstartapps-uitschakelen, win-app-webview2-runtime-belang-herstel, windows-app-repareren-resetten-keuze]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Windows-werkstation dat twee minuten nodig heeft om na het inloggen responsief te worden, heeft zelden een hardwareprobleem. Meestal starten tientallen updaters, chatclients, cloud-sync-agents, geplande taken en achtergrondservices tegelijk op. Door de opstartketen systematisch te inventariseren en alleen niet-essentiële onderdelen uit te schakelen of te vertragen, verlaag je de opstarttijd drastisch zonder VPN, beveiliging of Intune-beheer te breken.

## Belangrijkste opstartlocaties en beoordelingscriteria

Taakbeheer (**Opstart-apps**) toont slechts een deel van wat bij het starten en aanmelden wordt geladen. Beoordeel alle vier de lagen.

| Laag | Locatie of bron | Veilig om aan te passen? |
| --- | --- | --- |
| Opstart-apps (Taakbeheer / Run-sleutels) | `HKCU`/`HKLM\...\Run` en Opstartmappen | Ja voor losse launchers en fabrikant-updaters; laat beveiliging en OneDrive meestal aan |
| Geplande taken (`AtLogOn` / `AtStartup`) | Task Scheduler (`Get-ScheduledTask`) | Alleen niet-Microsoft updatetaken uitschakelen; laat Windows- en Intune-taken met rust |
| Windows-services (`Auto`) | `services.msc` / `Win32_Service` | Zet zware derde-partij services eventueel op **Automatisch (vertraagd starten)**; nooit blind uitschakelen |
| Opstartmeting (Logboek) | `Microsoft-Windows-Diagnostics-Performance/Operational` (Event ID `100`) | Biedt een objectieve nulmeting in milliseconden van de opstartduur |

## Stappenplan en commando's

Begin met een nulmeting van de recente opstarttijden en maak een compleet overzicht van opstartcommando's en aanmeldtaken.

```powershell safe
# 1. Recente opstarttijden (Event ID 100) uitlezen als nulmeting
Get-WinEvent -FilterHashtable @{
    LogName = "Microsoft-Windows-Diagnostics-Performance/Operational"
    Id      = 100
} -MaxEvents 5 -ErrorAction SilentlyContinue | ForEach-Object {
    [PSCustomObject]@{
        Tijdstip     = $_.TimeCreated
        OpstartSec   = [math]::Round(([xml]$_.ToXml()).Event.EventData.Data[6].'#text' / 1000, 1)
    }
}

# 2. Alle geregistreerde opstartcommando's (Run-sleutels en opstartmappen) tonen
Get-CimInstance -ClassName Win32_StartupCommand |
    Select-Object Name, Location, User, Command |
    Format-Table -AutoSize
```

Inventariseer daarnaast actieve geplande taken buiten het `\Microsoft\Windows\`-pad die bij aanmelding of opstarten draaien.

```powershell safe
# Niet-Windows geplande taken met trigger bij opstarten of aanmelden
Get-ScheduledTask | Where-Object {
    $_.State -ne "Disabled" -and
    $_.TaskPath -notlike "\Microsoft\Windows\*" -and
    ($_.Triggers.CimClass.CimClassName -match "MSFT_TaskLogonTrigger|MSFT_TaskBootTrigger")
} | Select-Object TaskPath, TaskName, State | Format-Table -AutoSize
```

Vertraag een zware, niet-kritieke service van derden naar **Automatisch (vertraagd starten)** in plaats van deze volledig uit te schakelen.

```cmd admin
REM Voorbeeld: derde-partij service op Automatisch (vertraagd starten) zetten
sc.exe config "AdobeARMservice" start= delayed-auto
```

## Voorbeeld

Uitvoer van de nulmeting en het overzicht van opstartcommando's op een trage laptop:

```text output
Tijdstip            OpstartSec
--------            ----------
15-12-2026 08:32:14       74.6
14-12-2026 08:29:03       78.2

Name           Location                                                        User
----           --------                                                        ----
OneDrive       HKU\S-1-5-21-...\SOFTWARE\Microsoft\Windows\CurrentVersion\Run  CORP\j.bakker
Teams          HKU\S-1-5-21-...\SOFTWARE\Microsoft\Windows\CurrentVersion\Run  CORP\j.bakker
SecurityHealth HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Run              Public
VendorUpdater  HKLM\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Run  Public
```

## Veelvoorkomende fouten

- **Beveiligings- of beheercomponenten uitschakelen**: schakel nooit `SecurityHealth`, EDR-agents, VPN-services of de `Microsoft Intune Management Extension` (`IntuneManagementExtension`) uit.
- **Meerdere aanpassingen tegelijk doorvoeren zonder te documenteren**: als een scanner, dockingstation of smartcard daarna niet meer werkt, weet je niet welke wijziging de oorzaak was. Pas per kleine groep aan en herstart.
- **De spatie na `start=` in `sc.exe` vergeten**: `sc.exe config "Naam" start= delayed-auto` vereist een spatie direct na het `=`-teken, anders geeft het commando een syntaxfout.
- **Alleen in Taakbeheer kijken**: veel commerciële software gebruikt geen Run-sleutel meer, maar een geplande taak bij aanmelding of een automatische service.

## Controle achteraf

Herstart het werkstation volledig (geen slaapstand) en voer opnieuw de Event ID `100`-controle uit om de nieuwe opstarttijd in seconden te vergelijken met de nulmeting. Controleer in Taakbeheer onder **Opstart-apps** de kolom **Opstartimpact** en test of audio, VPN, OneDrive en zakelijke randapparatuur normaal werken.
