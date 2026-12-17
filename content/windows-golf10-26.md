---
id: win-client-copilot-windows-11-beheer-beleid
title: Microsoft Copilot op Windows 11 zakelijk beheren of uitschakelen
category: windows
subcategory: Windows 11 Beheer
description: Beheer, beperk of schakel de consumentenversie van Microsoft Copilot op Windows 11-werkplekken uit via groepsbeleid, register en Appx-beheer om bedrijfsgegevens te beschermen.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Group Policy, Intune]
tags: [copilot, windows-11, bedrijfsgegevensbescherming, groepsbeleid, intune, windowsai, privacy, appx, endpointbeheer, ai-beleid]
wp: [B1-K1-W3, P2-K2-W1]
related: [win-client-recall-privacy-snapshot-beleid, win-client-widgets-nieuws-taakbalk-opschonen, windows-appx-standaardapps-verwijderen-herstellen-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op moderne Windows 11-installaties wordt de Microsoft Copilot-app standaard meegeleverd en soms vastgezet op de taakbalk. In een zakelijke omgeving wil je voorkomen dat medewerkers vertrouwelijke bedrijfsgegevens invoeren in de consumentenversie van Copilot zonder contractuele gegevensbescherming. Met dit stappenplan stel je vast welke Copilot-varianten aanwezig zijn, blokkeer of verwijder je de consumenten-app en baken je AI-gebruik af tot Microsoft 365 Copilot Chat met Enterprise Data Protection (EDP) via Entra ID.

## Belangrijkste onderdelen en parameters

Windows 11 maakt onderscheid tussen de losse consumenten-app (`Microsoft.Copilot`) en zakelijke Copilot-toegang via een Entra ID-werkaccount in de browser of Microsoft 365-apps.

| Onderdeel | Pad of waarde | Functie |
| --- | --- | --- |
| GPO-pad (gebruiker) | `Beheersjablonen\Windows-onderdelen\Windows Copilot` | Bevat de beleidsinstelling `Turn off Windows Copilot` |
| Registersleutel | `HKCU\Software\Policies\Microsoft\Windows\WindowsCopilot` | Bevat DWORD `TurnOffWindowsCopilot` (`1` = uitgeschakeld) |
| Intune CSP | `WindowsAI/TurnOffWindowsCopilot` | Centrale uitschakeling via Intune Settings Catalog |
| App-pakket | `Microsoft.Copilot` | De moderne Microsoft Store/MSIX-app voor consumenten-Copilot |
| Zakelijk alternatief | Microsoft 365 Copilot Chat (Entra ID) | Biedt Enterprise Data Protection: prompts worden niet gebruikt om modellen te trainen |

## Stappenplan en commando's

Controleer eerst of de Copilot-app is geïnstalleerd of voorgeïnstalleerd (provisioned) op de werkplek en of er al beleidsregels actief zijn.

```powershell safe
# Controleren of de Copilot-app aanwezig is voor huidige en nieuwe gebruikers
Get-AppxPackage -AllUsers -Name "*Microsoft.Copilot*" |
    Select-Object Name, PackageFullName, Version

Get-AppxProvisionedPackage -Online |
    Where-Object DisplayName -like "*Copilot*" |
    Select-Object DisplayName, PackageName

# Huidige beleidsinstelling in het register controleren
Get-ItemProperty -Path "HKCU:\Software\Policies\Microsoft\Windows\WindowsCopilot" -ErrorAction SilentlyContinue
```

Schakel Windows Copilot uit via het register (voor lokale tests of scripts zonder domein-GPO) en verwijder desgewenst het consumentenpakket zodat nieuwe gebruikersprofielen de app niet ontvangen.

```powershell change admin
# Copilot uitschakelen via beleidsregistersleutel (huidige gebruiker en machine)
$paden = @(
    "HKCU:\Software\Policies\Microsoft\Windows\WindowsCopilot",
    "HKLM:\Software\Policies\Microsoft\Windows\WindowsCopilot"
)
foreach ($pad in $paden) {
    if (-not (Test-Path $pad)) {
        New-Item -Path $pad -Force | Out-Null
    }
    Set-ItemProperty -Path $pad -Name "TurnOffWindowsCopilot" -Type DWord -Value 1
}

# Consumenten-Copilot verwijderen uit het standaardimage voor nieuwe gebruikers
Get-AppxProvisionedPackage -Online |
    Where-Object DisplayName -like "*Microsoft.Copilot*" |
    Remove-AppxProvisionedPackage -Online

# Consumenten-Copilot verwijderen voor alle bestaande gebruikers op de client
Get-AppxPackage -AllUsers -Name "*Microsoft.Copilot*" |
    Remove-AppxPackage -AllUsers
```

In een Active Directory- of Intune-omgeving configureer je dit centraal: gebruik in Intune de **Settings Catalog** en zoek op `Turn off Windows Copilot`, of gebruik **AppLocker / WDAC** om `Microsoft.Copilot` expliciet te blokkeren terwijl je zakelijke gebruikers via Edge en Entra ID doorverwijst naar Microsoft 365 Copilot Chat.

## Voorbeeld

Hieronder zie je de uitvoer na het inventariseren van de Copilot-pakketten op een standaard Windows 11 24H2-werkplek voordat het beleid is toegepast.

```text output
Name              PackageFullName                                        Version
----              ---------------                                        -------
Microsoft.Copilot Microsoft.Copilot_1.24112.123.0_neutral__8wekyb3d8bbwe 1.24112.123.0

DisplayName       PackageName
-----------       -----------
Microsoft.Copilot Microsoft.Copilot_1.24112.123.0_neutral__8wekyb3d8bbwe
```

Na het uitvoeren van de verwijdercommando's en het herstarten van Verkenner of de werkplek verdwijnt het Copilot-pictogram van de taakbalk en uit het startmenu.

## Veelvoorkomende fouten

- **Alleen `TurnOffWindowsCopilot` instellen op Windows 11 24H2**: op nieuwere builds is Copilot een losse MSIX-app (`Microsoft.Copilot`). Zonder het verwijderen of blokkeren van het pakket blijft de app soms via het startmenu startbaar.
- **Alleen `Remove-AppxPackage` uitvoeren zonder `Remove-AppxProvisionedPackage`**: de app verdwijnt dan wel voor de huidige gebruiker, maar komt terug zodra een nieuwe medewerker zich op het werkstation aanmeldt.
- **Verwarring tussen Windows Copilot en Microsoft 365 Copilot**: het blokkeren van `Microsoft.Copilot` op Windows raakt niet de betaalde Microsoft 365 Copilot-invoegtoepassingen in Word, Excel, Teams of Edge.
- **Geen zakelijk alternatief aanbieden**: wanneer je Copilot blokkeert zonder medewerkers te wijzen op het goedgekeurde zakelijke AI-portaal (met Entra ID), neemt het risico op schaduw-IT via externe websites toe.

## Controle achteraf

Verifieer na het toepassen van het beleid of de registersleutel actief is en het pakket niet meer voorkomt op het systeem.

```powershell safe
# Beleidswaarde en pakketstatus verifiëren
Get-ItemPropertyValue -Path "HKLM:\Software\Policies\Microsoft\Windows\WindowsCopilot" -Name "TurnOffWindowsCopilot"
Get-AppxPackage -AllUsers -Name "*Microsoft.Copilot*"
Get-AppxProvisionedPackage -Online | Where-Object DisplayName -like "*Copilot*"
```

De eerste opdracht moet `1` teruggeven en beide Appx-opdrachten horen geen uitvoer meer te tonen.

---
id: win-client-recall-privacy-snapshot-beleid
title: Windows Recall op Copilot+ PC's begrijpen en beheren via beleid
category: windows
subcategory: Beveiliging en Endpoint
description: Begrijp hoe Windows Recall snapshots opslaat op Copilot+ PC's, welke beveiligingseisen gelden en hoe je Recall volledig uitschakelt of beperkt via beleid en DISM.
kind: concept
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PowerShell, Group Policy, Intune, DISM]
tags: [recall, copilot-plus, snapshots, privacy, npu, windowsai, bitlocker, dism, groepsbeleid, compliance]
wp: [B1-K1-W3, P2-K2-W1]
related: [win-client-copilot-windows-11-beheer-beleid, win-client-arm64-snapdragon-prism-emulatie, windows-storage-sense-profielen-opruimen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Recall is een functie voor Copilot+ PC's die periodiek lokale schermafbeeldingen (snapshots) maakt en indexeert met de NPU, zodat gebruikers eerder bekeken scherminhoud kunnen terugzoeken. Hoewel Microsoft Recall opt-in heeft gemaakt en beveiligt met BitLocker, VBS en Windows Hello Enhanced Sign-in Security (ESS), vereisen veel organisaties vanuit AVG/GDPR of ISO 27001 dat Recall op beheerde werkplekken aantoonbaar geblokkeerd of verwijderd is. Dit artikel legt de werking, randvoorwaarden en beheermogelijkheden uit.

## Belangrijkste onderdelen en parameters

Recall werkt uitsluitend op Copilot+ PC's (hardware met een NPU van minimaal 40 TOPS) en is op zakelijke edities (Enterprise/Education) standaard uitgeschakeld totdat een beheerder inschakeling toestaat.

| Onderdeel | Beleid of waarde | Functie |
| --- | --- | --- |
| `AllowRecallEnablement` | `HKLM\SOFTWARE\Policies\Microsoft\Windows\WindowsAI` (DWORD `0`) | Blokkeert dat gebruikers Recall überhaupt kunnen inschakelen |
| `DisableAIDataAnalysis` | `HKLM\SOFTWARE\Policies\Microsoft\Windows\WindowsAI` (DWORD `1`) | Schakelt het opslaan van snapshots door Recall direct uit |
| `SetMaximumStorageSpaceForSnapshots` | `WindowsAI`-beleid (MB) | Beperkt de maximale schijfruimte voor lokale snapshots |
| `SetMaximumStorageDurationForSnapshots` | `WindowsAI`-beleid (dagen) | Stelt de maximale bewaartermijn van snapshots in |
| Optionele functie `Recall` | `DISM /Online /Disable-Feature /FeatureName:Recall` | Verwijdert de Recall-functie volledig uit de Windows-installatie |
| Harde beveiligingseisen | BitLocker + VBS + Windows Hello ESS | Zonder deze lagen kan Recall geen versleutelde snapshot-database starten |

## Stappenplan en commando's

Controleer eerst of de optionele functie `Recall` op het systeem aanwezig en ingeschakeld is, en lees de huidige `WindowsAI`-beleidssleutels uit.

```powershell safe
# Status van de optionele Windows-functie Recall controleren (alleen aanwezig op 24H2+)
Get-WindowsOptionalFeature -Online -FeatureName "Recall" -ErrorAction SilentlyContinue |
    Select-Object FeatureName, State

# Huidige WindowsAI-beleidssleutels uitlezen
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsAI" -ErrorAction SilentlyContinue
```

Om Recall op een zakelijk werkstation definitief te blokkeren, stel je beide registersleutels in (of configureer je ze via Intune Settings Catalog onder **Windows AI**) en schakel je de optionele functie uit met DISM.

```powershell change admin
# Recall-inschakeling en snapshot-opslag blokkeren via registerbeleid
$pad = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsAI"
if (-not (Test-Path $pad)) {
    New-Item -Path $pad -Force | Out-Null
}
Set-ItemProperty -Path $pad -Name "AllowRecallEnablement" -Type DWord -Value 0
Set-ItemProperty -Path $pad -Name "DisableAIDataAnalysis" -Type DWord -Value 1

# Optionele functie Recall uitschakelen via DISM (vereist herstart)
dism.exe /Online /Disable-Feature /FeatureName:Recall /NoRestart
```

Wil je Recall in een gecontroleerde pilot juist toestaan met strikte privacygrenzen? Gebruik dan de Intune Settings Catalog-instellingen `SetDenyAppList` (om bijvoorbeeld wachtwoordmanagers, EPD-systemen of HR-applicaties uit te sluiten) en `SetDenyURIs` (voor gevoelige intranet- of bankdomeinen).

## Voorbeeld

Hieronder zie je de uitvoer van het controleren van de Recall-functie en de beleidssleutels op een Windows 11 24H2-client na het toepassen van de blokkade.

```text output
FeatureName State
----------- -----
Recall      Disabled

AllowRecallEnablement : 0
DisableAIDataAnalysis : 1
PSPath                : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Microsoft\Windows\WindowsAI
```

Zodra `State` op `Disabled` staat en de machine is herstart, zijn de Recall-binaire bestanden niet langer actief op het systeem.

## Veelvoorkomende fouten

- **Aannemen dat Recall op elke Windows 11-pc draait**: Recall is alleen beschikbaar op gecertificeerde Copilot+ PC's met een geschikte NPU; op reguliere x64-laptops zonder 40+ TOPS NPU is de functie niet bruikbaar, al kan de functie-ingang wel zichtbaar zijn in `DISM`.
- **Vergeten dat `Disable-Feature` een herstart vereist**: zolang de pc niet opnieuw is opgestart, blijft de status `DisablePending`.
- **Alleen gebruikersbeleid (`HKCU`) instellen**: op gedeelde werkstations moet Recall op machineniveau (`HKLM`) via GPO of Intune worden afgedwongen, zodat lokale beheerders of nieuwe profielen de instelling niet omzeilen.
- **Privacyfilter overschatten bij toegestane pilot**: ingebouwde filters voor gevoelige gegevens (zoals creditcardnummers) bieden geen 100% garantie voor bedrijfsspecifieke klantgegevens; sluit kritieke apps daarom altijd expliciet uit.

## Controle achteraf

Verifieer na een herstart dat de functie `Recall` is uitgeschakeld en dat de beleidswaarden behouden zijn gebleven.

```powershell safe
# Controleren of Recall definitief uitgeschakeld is
(Get-WindowsOptionalFeature -Online -FeatureName "Recall" -ErrorAction SilentlyContinue).State
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsAI" |
    Select-Object AllowRecallEnablement, DisableAIDataAnalysis
```

Wanneer `State` de waarde `Disabled` geeft (of leeg blijft op niet-ondersteunde builds) en `AllowRecallEnablement` op `0` staat, is de werkplek compliant.

---
id: win-client-arm64-snapdragon-prism-emulatie
title: Windows 11 op ARM64 (Snapdragon) en Prism-emulatie beoordelen
category: windows
subcategory: Windows 11 Beheer
description: Beoordeel de zakelijke inzetbaarheid van Windows 11 op ARM64-laptops, herken geëmuleerde x64-apps onder Prism en voorkom driverproblemen bij printers en VPN's.
kind: reference
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, ARM64]
tags: [arm64, snapdragon, prism, emulatie, drivers, compatibiliteit, hardware, vpn, printers, windows-11]
wp: [B1-K1-W1, B1-K1-W3]
related: [win-client-recall-privacy-snapshot-beleid, win-client-windows-app-sdk-winget-store, windows-winget-apps-veilig-beheren]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Laptops met Qualcomm Snapdragon X-processors (ARM64) bieden een aanzienlijk langere accuduur en snelle ontwaking uit stand-by. Vanaf Windows 11 24H2 verzorgt de nieuwe **Prism**-emulator de vertaling van x86- en x64-applicaties naar ARM64 met veel betere prestaties dan eerdere Windows-versies. Toch lopen zakelijke uitrollen soms vast op één kritiek punt: kernel-mode drivers (zoals oude VPN-clients, printerdrivers of legacy-beveiligingsagents) kunnen niet worden geëmuleerd. Dit naslagartikel helpt je om compatibiliteit systematisch te toetsen.

## Belangrijkste onderdelen en compatibiliteitsregels

Niet alle softwarelagen op Windows 11 on ARM gedragen zich hetzelfde. Het onderscheid tussen user-mode applicaties en kernel-mode drivers is doorslaggevend.

| Softwarelaag | Ondersteuning op ARM64 | Toelichting voor beheerders |
| --- | --- | --- |
| Native ARM64-apps | Volledig native | Maximale snelheid en accuduur (bijv. Microsoft 365, Edge, Teams, VS Code, 7-Zip) |
| Arm64EC-apps | Hybride (native + x64-plug-ins) | Combineert native ARM64-prestaties met bestaande x64-invoegtoepassingen |
| User-mode x86/x64-apps | Geëmuleerd via Prism | Werkt voor de meeste kantoor- en LOB-apps; lichte CPU-overhead bij eerste start |
| Kernel-mode drivers (`.sys`) | Alleen native ARM64 | x64-stuurprogramma's laden **niet**; vereist ARM64-driver van leverancier |
| Printers en scanners | Mopria / IPP Class Driver | Gebruik standaard Windows IPP-drivers in plaats van fabrikantspecifieke x64-pakketten |
| VPN en EDR/AV | Native ARM64 vereist | Controleer vooraf of je VPN-client (bijv. GlobalProtect, FortiClient, AnyConnect) een ARM64-build heeft |

## Stappenplan en commando's

Controleer eerst de processorarchitectuur van de werkplek en inventariseer de geïnstalleerde stuurprogramma's van derden.

```powershell safe
# Processorarchitectuur en systeemtype controleren
[PSCustomObject]@{
    EnvArchitectuur = $env:PROCESSOR_ARCHITECTURE
    SysteemType     = (Get-CimInstance -ClassName Win32_ComputerSystem).SystemType
    Processor       = (Get-CimInstance -ClassName Win32_Processor).Name
    OSVersie        = (Get-CimInstance -ClassName Win32_OperatingSystem).Version
}

# Geïnstalleerde stuurprogramma's van derden controleren op leverancier en klasse
Get-CimInstance -ClassName Win32_PnPSignedDriver |
    Where-Object { $_.DriverProviderName -and $_.DriverProviderName -ne "Microsoft" } |
    Select-Object DeviceName, DeviceClass, DriverProviderName, DriverVersion |
    Sort-Object DeviceClass, DeviceName |
    Select-Object -First 20
```

Om te testen of een specifieke x64-applicatie stabiel draait onder Prism, kun je per uitvoerbaar bestand de emulatie-instellingen aanpassen (Rechtermuisknop op `.exe` -> **Eigenschappen** -> **Compatibiliteit** -> **Emulatie-instellingen wijzigen**). Daarmee kun je onder andere striktere geheugensynchronisatie inschakelen als een oudere applicatie crasht.

Controleer daarnaast met `pnputil` of een gedownload driverpakket daadwerkelijk een ARM64-sectie bevat voordat je het via Intune uitrolt.

```cmd safe
:: Overzicht van alle OEM-drivers in de Windows Driver Store
pnputil /enum-drivers
```

## Voorbeeld

Hieronder zie je de verwachte PowerShell-uitvoer op een Windows 11 24H2-laptop met een Snapdragon-processor.

```text output
EnvArchitectuur : ARM64
SysteemType     : ARM64-based PC
Processor       : Snapdragon(R) X Elite - X1E78100 - Qualcomm(R) Oryon(TM) CPU
OSVersie        : 10.0.26100
```

In Taakbeheer (tabblad **Details**, kolom **Architectuur** inschakelen) zie je per actief proces direct of het `ARM64`, `x64` of `x86` betreft.

## Veelvoorkomende fouten

- **Oude x64-printerdrivers uitrollen via printserver**: Point and Print met fabrikantspecifieke x64-drivers faalt op ARM64. Schakel over op **Windows Protected Print Mode** of de ingebouwde **Microsoft IPP Class Driver**.
- **VPN-client pas testen na hardware-aankoop**: sommige zakelijke VPN-clients gebruiken nog een virtuele x64-netwerkadapterdriver. Controleer de ARM64-ondersteuning van VPN, smartcard-middleware en EDR vóór de aanschaf.
- **x64-versie van een app installeren terwijl er een ARM64-versie bestaat**: via `winget` of Intune wordt soms per ongeluk een vaste x64-installer gepusht. Kies waar mogelijk de native ARM64-installer voor betere accuduur.
- **Vergeten dat WSL 2 en Hyper-V ARM64-images gebruiken**: Linux-distributies en Docker-containers in WSL 2 op Snapdragon draaien standaard `arm64`/`aarch64`-images, geen `amd64`-containers zonder extra emulatie.

## Controle achteraf

Controleer na het installeren van de zakelijke standaardapplicaties of er apparaten met foutcodes in Apparaatbeheer staan (bijvoorbeeld door een ontbrekende ARM64-driver).

```powershell safe
# Apparaten met driverfouten (ConfigManagerErrorCode ongelijk aan 0) opsporen
Get-CimInstance -ClassName Win32_PnPEntity |
    Where-Object { $_.ConfigManagerErrorCode -ne 0 } |
    Select-Object Name, DeviceID, ConfigManagerErrorCode
```

Als deze opdracht geen resultaten teruggeeft en alle kernapplicaties en VPN-verbindingen naar behoren functioneren, is de ARM64-werkplek inzetbaar voor de doelgroep.

---
id: win-client-phone-link-zakelijk-beleid
title: Telefoonkoppeling (Phone Link) zakelijk beheren of blokkeren
category: windows
subcategory: Beveiliging en Endpoint
description: Blokkeer of beheer Telefoonkoppeling (Phone Link) op zakelijke Windows 11-werkplekken via groepsbeleid, register en Appx-beheer om ongewenste gegevensuitwisseling met privételefoons te voorkomen.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Group Policy, Intune]
tags: [phone-link, telefoonkoppeling, yourphone, dlp, groepsbeleid, intune, byod, appx, beveiliging, windows-11]
wp: [B1-K1-W3, P2-K2-W1]
related: [win-client-widgets-nieuws-taakbalk-opschonen, windows-appx-standaardapps-verwijderen-herstellen-powershell, windows-achtergrondrechten-apps]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **Telefoonkoppeling (Phone Link)** kunnen gebruikers hun Android-toestel of iPhone koppelen aan Windows 11 om sms-berichten, foto's, meldingen en bestanden rechtstreeks vanaf de pc te bekijken en te kopiëren. In beveiligde zakelijke omgevingen vormt dit een risico voor datalekken (DLP), omdat bedrijfsgegevens eenvoudig naar een onbeheerde privételefoon kunnen worden verplaatst. Met dit stappenplan blokkeer je de koppeling op systeemniveau en verwijder je indien gewenst het app-pakket.

## Belangrijkste onderdelen en parameters

Het beheersen van Telefoonkoppeling gebeurt op twee niveaus: het uitschakelen van het OS-koppelingsbeleid (`EnableMmx`) en het beheren van het Store-pakket `Microsoft.YourPhone`.

| Onderdeel | Pad of waarde | Functie |
| --- | --- | --- |
| GPO-pad | `Computerconfiguratie\Beheersjablonen\Systeem\OS-beleid` | Instelling *Koppelen van telefoon en pc inschakelen* (`Enable Phone-PC linking on this device`) |
| Registersleutel | `HKLM\SOFTWARE\Policies\Microsoft\Windows\System` | DWORD `EnableMmx` (`0` = geblokkeerd, `1` = toegestaan) |
| Intune-beleid | Settings Catalog -> `Connectivity` / `System` | Instelling `Allow Phone Link` op `Not allowed` zetten |
| Appx-pakket | `Microsoft.YourPhone` | De gebruikersinterface van Telefoonkoppeling op Windows 11 |
| Aanvullende functie | `MicrosoftWindows.CrossDevice` | Systeemcomponent voor apparaatoverschrijdende ervaringen (mobiele apparaten in Instellingen) |

## Stappenplan en commando's

Controleer eerst of `EnableMmx` al via beleid is ingesteld en welke versies van het Telefoonkoppeling-pakket op de werkplek staan.

```powershell safe
# Huidige beleidsinstelling voor Phone-PC-koppeling controleren
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\System" -Name "EnableMmx" -ErrorAction SilentlyContinue

# Geïnstalleerde Phone Link-pakketten tonen
Get-AppxPackage -AllUsers -Name "*Microsoft.YourPhone*" |
    Select-Object Name, PackageFullName, Version
```

Blokkeer Telefoonkoppeling op machineniveau via het register en verwijder het voorgeïnstalleerde pakket zodat de app niet meer startbaar is.

```powershell change admin
# Phone-PC-koppeling (EnableMmx) uitschakelen via machinebeleid
$pad = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\System"
if (-not (Test-Path $pad)) {
    New-Item -Path $pad -Force | Out-Null
}
Set-ItemProperty -Path $pad -Name "EnableMmx" -Type DWord -Value 0

# Optioneel: Telefoonkoppeling-app verwijderen uit standaardimage en voor huidige gebruikers
Get-AppxProvisionedPackage -Online |
    Where-Object DisplayName -eq "Microsoft.YourPhone" |
    Remove-AppxProvisionedPackage -Online

Get-AppxPackage -AllUsers -Name "Microsoft.YourPhone" |
    Remove-AppxPackage -AllUsers
```

In een omgeving met Active Directory pas je bij voorkeur de GPO **Koppelen van telefoon en pc inschakelen** aan op **Uitgeschakeld** en koppel je deze aan de werkstation-OU, zodat de instelling na updates automatisch behouden blijft.

## Voorbeeld

Hieronder zie je de uitvoer bij het verifiëren van de registersleutel en de pakketstatus op een beveiligde Windows 11-client.

```text output
EnableMmx : 0
PSPath    : Microsoft.PowerShell.Core\Registry::HKEY_LOCAL_MACHINE\SOFTWARE\Policies\Microsoft\Windows\System
```

Wanneer een gebruiker nu via **Instellingen > Bluetooth en apparaten > Mobiele apparaten** een telefoon probeert te koppelen, wordt de optie geblokkeerd met de melding dat sommige instellingen door de organisatie worden beheerd.

## Veelvoorkomende fouten

- **Alleen de app verwijderen zonder `EnableMmx` op `0` te zetten**: via de Microsoft Store of een Windows-onderdelenupdate kan `Microsoft.YourPhone` opnieuw worden geïnstalleerd als de beleidssleutel ontbreekt.
- **Vergeten dat Bluetooth-bestandsoverdracht losstaat van Phone Link**: het uitschakelen van Telefoonkoppeling blokkeert niet automatisch klassieke Bluetooth-bestandsoverdracht (OBEX); beheer Bluetooth-profielen apart als dat binnen je DLP-beleid valt.
- **Alleen `HKCU` aanpassen**: het beleid `EnableMmx` hoort onder `HKLM` zodat het voor alle gebruikers op de werkplek geldt.
- **Verwachten dat bestaande koppelingen direct zonder herstart verdwijnen**: een actieve sessie of achtergrondproces (`PhoneExperienceHost.exe`) wordt pas volledig beëindigd na afmelden of herstarten.

## Controle achteraf

Controleer na het toepassen van het beleid (en een herstart of `gpupdate /force`) of de waarde op `0` staat en of er geen actief proces meer draait.

```powershell safe
# Beleidswaarde en actieve processen verifiëren
Get-ItemPropertyValue -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\System" -Name "EnableMmx"
Get-Process -Name "PhoneExperienceHost" -ErrorAction SilentlyContinue
```

De eerste opdracht geeft `0` terug en `Get-Process` geeft geen actieve processen meer weer.

---
id: win-client-widgets-nieuws-taakbalk-opschonen
title: Consumentenfuncties, Widgets en tips op Windows 11 uitschakelen
category: windows
subcategory: Register en Beleid
description: Schakel Widgets, nieuwsfeeds, voorgestelde apps, tips en zoekhoogtepunten uit op zakelijke Windows 11-werkplekken via groepsbeleid en register.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell, Group Policy, Intune]
tags: [widgets, cloudcontent, taakbalk, consumentenfuncties, zoekhoogtepunten, groepsbeleid, opschonen, windows-11, register, werkplekbeheer]
wp: [B1-K1-W3, P2-K2-W1]
related: [win-client-copilot-windows-11-beheer-beleid, win-client-phone-link-zakelijk-beleid, windows-appx-standaardapps-verwijderen-herstellen-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een standaard Windows 11-installatie toont diverse consumentengerichte onderdelen: het Widgets-bord met MSN-nieuws op de taakbalk, zoekhoogtepunten (Search Highlights) in het zoekvak, tips op het vergrendelscherm en voorgestelde apps in het startmenu. Op zakelijke werkplekken leiden deze elementen af, genereren ze onnodig netwerkverkeer en zorgen ze voor een onrustig werkblad. Met vier gerichte beleidsinstellingen maak je de interface strak en zakelijk.

## Belangrijkste onderdelen en parameters

Alle onderstaande instellingen zijn beschikbaar via Active Directory Group Policy (ADMX), Intune Settings Catalog en rechtstreeks via machineniveau-registersleutels.

| Functie | Registersleutel | Waarde (DWORD) | Effect |
| --- | --- | --- | --- |
| Widgets en nieuws | `HKLM\SOFTWARE\Policies\Microsoft\Dsh` | `AllowNewsAndInterests` = `0` | Verwijdert het Widgets-pictogram en blokkeert het Widgets-bord |
| Consumentenervaringen | `HKLM\SOFTWARE\Policies\Microsoft\Windows\CloudContent` | `DisableWindowsConsumerFeatures` = `1` | Voorkomt automatische voorgestelde apps (alleen Enterprise/Education) |
| Windows-tips | `HKLM\SOFTWARE\Policies\Microsoft\Windows\CloudContent` | `DisableSoftLanding` = `1` | Schakelt tips en suggesties tijdens het gebruik van Windows uit |
| Zoekhoogtepunten | `HKLM\SOFTWARE\Policies\Microsoft\Windows\Windows Search` | `EnableDynamicContentInWSB` = `0` | Verwijdert dagelijkse illustraties en nieuwsitems uit het zoekvak |

## Stappenplan en commando's

Controleer eerst welke van deze beleidssleutels al aanwezig zijn op het werkstation.

```powershell safe
# Huidige status van beleidssleutels voor Widgets, CloudContent en Search opvragen
$sleutels = @(
    "HKLM:\SOFTWARE\Policies\Microsoft\Dsh",
    "HKLM:\SOFTWARE\Policies\Microsoft\Windows\CloudContent",
    "HKLM:\SOFTWARE\Policies\Microsoft\Windows\Windows Search"
)
foreach ($pad in $sleutels) {
    if (Test-Path $pad) {
        Get-ItemProperty -Path $pad
    } else {
        Write-Output "Niet geconfigureerd: $pad"
    }
}
```

Pas vervolgens de vier beleidsinstellingen toe met beheerrechten. Voor een hele vloot gebruik je dezelfde instellingen via GPO of Intune Settings Catalog.

```powershell change admin
# 1. Widgets uitschakelen
$dsh = "HKLM:\SOFTWARE\Policies\Microsoft\Dsh"
New-Item -Path $dsh -Force | Out-Null
Set-ItemProperty -Path $dsh -Name "AllowNewsAndInterests" -Type DWord -Value 0

# 2. Consumentenfuncties en Windows-tips uitschakelen
$cloud = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\CloudContent"
New-Item -Path $cloud -Force | Out-Null
Set-ItemProperty -Path $cloud -Name "DisableWindowsConsumerFeatures" -Type DWord -Value 1
Set-ItemProperty -Path $cloud -Name "DisableSoftLanding" -Type DWord -Value 1

# 3. Zoekhoogtepunten in de taakbalk uitschakelen
$search = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\Windows Search"
New-Item -Path $search -Force | Out-Null
Set-ItemProperty -Path $search -Name "EnableDynamicContentInWSB" -Type DWord -Value 0
```

Herstart daarna Windows Verkenner (`explorer.exe`) of meld de gebruiker opnieuw aan zodat de taakbalk de wijzigingen direct overneemt.

## Voorbeeld

Hieronder zie je een compact controleoverzicht nadat alle vier de registersleutels op een Windows 11 Enterprise-werkplek zijn ingesteld.

```text output
Instelling                     Waarde
----------                     ------
AllowNewsAndInterests               0
DisableWindowsConsumerFeatures      1
DisableSoftLanding                  1
EnableDynamicContentInWSB           0
```

Op de taakbalk zijn het weer-/widgetspictogram en het zoekhoogtepunt-icoon verdwenen, en nieuwe gebruikersprofielen krijgen geen voorgestelde consumentenapps meer in het startmenu.

## Veelvoorkomende fouten

- **`DisableWindowsConsumerFeatures` gebruiken op Windows 11 Pro**: Microsoft respecteert dit specifieke beleid officieel alleen op Windows 11 Enterprise en Education. Op Pro-werkstations moet je voorgestelde apps en startmenu-indelingen aanvullend via Intune of een aangepaste Start-lay-out beheren.
- **Taakbalk niet herladen tijdens testen**: zonder af- en aanmelden of het herstarten van `explorer.exe` lijkt het alsof de registerwijziging geen effect heeft.
- **Vergeten dat lokale registeraanpassingen worden overschreven door GPO**: als een domein-GPO dezelfde instellingen anders configureert, wint de GPO bij de volgende beleidsverversing.
- **Te agressief systeem-apps verwijderen**: verwijder `MicrosoftWindows.Client.WebExperience` (Widgets-pakket) niet zomaar als beleid volstaat; het uitschakelen via `AllowNewsAndInterests = 0` is veiliger en voorkomt foutmeldingen bij cumulatieve updates.

## Controle achteraf

Verifieer alle vier de waarden met één overzichtelijk PowerShell-commando.

```powershell safe
# Alle vier de opschooninstellingen in één tabel controleren
[PSCustomObject]@{
    AllowNewsAndInterests          = (Get-ItemPropertyValue -Path "HKLM:\SOFTWARE\Policies\Microsoft\Dsh" -Name "AllowNewsAndInterests" -ErrorAction SilentlyContinue)
    DisableWindowsConsumerFeatures = (Get-ItemPropertyValue -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\CloudContent" -Name "DisableWindowsConsumerFeatures" -ErrorAction SilentlyContinue)
    DisableSoftLanding             = (Get-ItemPropertyValue -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\CloudContent" -Name "DisableSoftLanding" -ErrorAction SilentlyContinue)
    EnableDynamicContentInWSB      = (Get-ItemPropertyValue -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\Windows Search" -Name "EnableDynamicContentInWSB" -ErrorAction SilentlyContinue)
}
```

Wanneer de waarden achtereenvolgens `0`, `1`, `1` en `0` zijn en de taakbalk schoon blijft na heraanmelden, is de configuratie geslaagd.

---
id: win-client-energy-saver-accubesparing-24h2
title: Windows 11 Energiebesparing (Energy Saver) instellen met powercfg
category: windows
subcategory: Windows 11 Beheer
description: Configureer Windows 11 Energiebesparing op accu en netstroom met powercfg en begrijp het effect op achtergrond-sync, OneDrive en schermhelderheid.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD, PowerShell]
tags: [energy-saver, energiebesparing, accubesparing, powercfg, batterij, onedrive, achtergrond-sync, laptop, windows-11, energiebeheer]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-power-mode-per-situatie, windows-achtergrondrechten-apps, windows-onedrive-on-demand-status]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vanaf Windows 11 24H2 vervangt en verbreedt **Energiebesparing (Energy Saver)** de vroegere accubesparing. De functie werkt niet alleen wanneer een laptop op de accu draait, maar kan ook op netstroom (inclusief desktops) worden geactiveerd om het stroomverbruik te verlagen. Omdat Energiebesparing achtergrondactiviteiten zoals OneDrive-synchronisatie en bepaalde e-mail- of app-updates pauzeert, is het belangrijk om de drempelwaarde en het gedrag bewust in te stellen.

## Belangrijkste onderdelen en parameters

Energiebesparing wordt aangestuurd via het energiesubsysteem `SUB_ENERGYSAVER` in `powercfg`. De instellingen kunnen apart worden vastgelegd voor netstroom (`AC`) en accu (`DC`).

| Onderdeel | `powercfg`-alias of effect | Toelichting |
| --- | --- | --- |
| Drempelwaarde op accu | `SUB_ENERGYSAVER` / `ESBATTTHRESHOLD` (`DC`) | Accupercentage waarop Energiebesparing automatisch inschakelt (standaard `20` of `30`, `0` = nooit automatisch) |
| Stand op netstroom | `SUB_ENERGYSAVER` / `ESBATTTHRESHOLD` (`AC`) | `0` = uit op netstroom, `100` = altijd aan op netstroom |
| Schermhelderheid | `SUB_ENERGYSAVER` / `ESBRIGHTNESS` | Relatieve schermhelderheid (percentage) wanneer Energiebesparing actief is (standaard `70`) |
| Achtergrond-sync | OneDrive en Store-apps | OneDrive pauzeert automatische sync; gebruikers kunnen sync handmatig 2 uur hervatten |
| Windows Update | Niet-kritieke updates | Uitgesteld tot de laptop op netstroom hangt of Energiebesparing uitstaat; kritieke beveiligingsupdates gaan door |

## Stappenplan en commando's

Lees eerst de huidige Energiebesparing-instellingen van het actieve energiebeheerschema uit met `powercfg`.

```cmd safe
:: Huidige instellingen van het subsysteem Energiebesparing opvragen
powercfg /query SCHEME_CURRENT SUB_ENERGYSAVER
```

Stel vervolgens voor een zakelijke laptop in dat Energiebesparing automatisch inschakelt onder 30% acculading, uit blijft op netstroom en de schermhelderheid beperkt tot 70%. Activeer het schema direct zodat de wijziging meteen ingaat.

```cmd admin
:: Energiebesparing automatisch inschakelen bij 30% op accu (DC)
powercfg /setdcvalueindex SCHEME_CURRENT SUB_ENERGYSAVER ESBATTTHRESHOLD 30

:: Energiebesparing standaard uitlaten op netstroom (AC)
powercfg /setacvalueindex SCHEME_CURRENT SUB_ENERGYSAVER ESBATTTHRESHOLD 0

:: Schermhelderheid bij actieve Energiebesparing instellen op 70%
powercfg /setdcvalueindex SCHEME_CURRENT SUB_ENERGYSAVER ESBRIGHTNESS 70

:: Wijzigingen direct activeren in het huidige schema
powercfg /setactive SCHEME_CURRENT
```

Wil je onderzoeken of een laptop snel leegloopt of vaak in Energiebesparing schiet? Genereer dan een volledig accurapport.

```cmd safe
:: Accurapport genereren voor diagnose
powercfg /batteryreport /output "C:\Temp\battery-report.html"
```

## Voorbeeld

Hieronder zie je een ingekorte weergave van de `powercfg /query`-uitvoer na het instellen van de drempelwaarde op 30% (`0x0000001e` in hexadecimaal).

```text output
Subgroup GUID: de830923-a562-41af-a086-e3a2c6bad2da  (Energy Saver Settings)
  Power Setting GUID: e69653ca-cf7f-4f05-aa73-cb833fa90ad4  (Energy Saver Battery Threshold)
    Minimum Possible Setting: 0x00000000
    Maximum Possible Setting: 0x00000064
    Possible Settings units: %
    Current AC Power Setting Index: 0x00000000
    Current DC Power Setting Index: 0x0000001e
```

De hexadecimale waarde `0x0000001e` komt overeen met decimaal `30` (30%).

## Veelvoorkomende fouten

- **Gebruikers melden dat OneDrive niet meer synchroniseert**: wanneer Energiebesparing actief is (blad-icoon op het batterijsymbool), pauzeert OneDrive opzettelijk. Controleer altijd eerst de Energiebesparing-status voordat je OneDrive opnieuw instelt.
- **Vergeten om `powercfg /setactive SCHEME_CURRENT` uit te voeren**: zonder deze laatste stap worden de nieuwe indexwaarden wel opgeslagen, maar niet direct toegepast op de lopende sessie.
- **Hexadecimale waarden verkeerd aflezen**: `powercfg /query` toont getallen in hexadecimaal (`0x1e` = 30, `0x64` = 100), terwijl je bij `/setdcvalueindex` gewone decimale getallen invult.
- **Energiebesparing op `100` op netstroom zetten bij zware werkstations**: dit vertraagt achtergrondtaken zoals Teams-updates en bestandsindexering ook wanneer de laptop op een dockingstation staat.

## Controle achteraf

Controleer de ingestelde waarden opnieuw met `powercfg` of open de grafische instellingenpagina om te zien of Windows de nieuwe drempelwaarde overneemt.

```powershell safe
# Huidige Energiebesparing-instellingen controleren en grafische pagina openen
powercfg /query SCHEME_CURRENT SUB_ENERGYSAVER | Select-String -Pattern "Energy Saver|Current AC|Current DC"
```

Wanneer `Current AC Power Setting Index` op `0x00000000` staat en `Current DC Power Setting Index` op `0x0000001e`, is de configuratie correct toegepast.

---
id: win-client-voice-typing-dictatie-nederlands
title: Spraakgestuurd typen (Win+H) en offline spraakpakketten instellen
category: windows
subcategory: Windows 11 Beheer
description: Configureer Spraakgestuurd typen (Win+H) in het Nederlands op Windows 11, installeer het offline spraakpakket via PowerShell en los microfoon- of privacyproblemen op.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell]
tags: [voice-typing, spraakgestuurd-typen, dictatie, win-h, nederlands, spraakpakket, toegankelijkheid, microfoon, privacy, windows-11]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-toegankelijkheid-verteller-vergrootglas-werkplek, win-client-focus-sessions-klok-productiviteit, windows-achtergrondrechten-apps]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met **Spraakgestuurd typen (`Win + H`)** kunnen gebruikers op Windows 11 rechtstreeks in elk tekstveld (zoals Outlook, Word, Teams of een ticketsysteem) dicteren in het Nederlands, inclusief automatische interpunctie. Dit verhoogt de toegankelijkheid voor medewerkers met RSI-klachten of lees-/schrijfondersteuning en versnelt het vastleggen van notities. In zakelijke omgevingen faalt `Win + H` echter vaak door geblokkeerde online spraakherkenning, ontbrekende Nederlandse taalcomponenten of uitgeschakelde microfoonrechten.

## Belangrijkste onderdelen en parameters

Spraakgestuurd typen gebruikt de actieve toetsenbordtaal en vereist spraakcomponenten plus toestemming voor microfoongebruik.

| Onderdeel | Pad of naam | Functie |
| --- | --- | --- |
| Sneltoets | `Win + H` | Opent de zwevende balk voor Spraakgestuurd typen in het actieve tekstveld |
| Offline spraakpakket (NL) | `Language.Speech~~~nl-NL~0.0.1.0` | Feature on Demand (FoD) voor Nederlandse spraakherkenning en -synthese |
| Basistaalpakket (NL) | `Language.Basic~~~nl-NL~0.0.1.0` | Basisondersteuning voor Nederlandse spelling en tekstinvoer |
| Online spraakherkenning | `HKCU\Software\Microsoft\Speech_OneCore\Settings\OnlineSpeechPrivacy` | DWORD `HasAccepted` (`1` = ingeschakeld voor cloudgebaseerde dictatie) |
| Microfoonprivacy | `HKCU\Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\microphone` | Moet op `Allow` staan zodat Windows-invoer de microfoon mag gebruiken |

## Stappenplan en commando's

Controleer eerst welke gebruikersinvoertalen en spraakpakketten op de Windows 11-werkplek zijn geïnstalleerd en of microfoontoegang is toegestaan.

```powershell safe
# Invoertalen van de huidige gebruiker controleren
Get-WinUserLanguageList | Select-Object LanguageTag, Autonym

# Status van het Nederlandse spraakpakket (FoD) controleren
Get-WindowsCapability -Online |
    Where-Object { $_.Name -like "Language.Speech~~~nl-NL*" -or $_.Name -like "Language.Basic~~~nl-NL*" } |
    Select-Object Name, State

# Microfoon- en online spraakinstellingen controleren
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\microphone" -Name "Value" -ErrorAction SilentlyContinue
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Speech_OneCore\Settings\OnlineSpeechPrivacy" -Name "HasAccepted" -ErrorAction SilentlyContinue
```

Als het Nederlandse spraakpakket nog op `NotPresent` staat, installeer je de Feature on Demand met beheerrechten via PowerShell. Let op: in WSUS-omgevingen moet de beleidsinstelling voor optionele onderdelen via Windows Update (of een lokale FoD-bron) beschikbaar zijn.

```powershell change admin
# Nederlands basistaalpakket en spraakpakket installeren
Add-WindowsCapability -Online -Name "Language.Basic~~~nl-NL~0.0.1.0"
Add-WindowsCapability -Online -Name "Language.Speech~~~nl-NL~0.0.1.0"
```

Open indien nodig de instellingenpagina voor Spraak om online spraakherkenning of de standaardmicrofoon te controleren:

```powershell safe
# Windows-instellingen voor Spraak en Geluidsinvoer openen
Start-Process "ms-settings:privacy-speech"
Start-Process "ms-settings:sound"
```

## Voorbeeld

Hieronder zie je de uitvoer nadat het Nederlandse basistaalpakket en spraakpakket succesvol zijn geïnstalleerd.

```text output
Name                            State
----                            -----
Language.Basic~~~nl-NL~0.0.1.0  Installed
Language.Speech~~~nl-NL~0.0.1.0 Installed
```

Druk daarna in Kladblok of Word op `Win + H`, klik op het tandwielpictogram op de dictatiebalk en schakel **Automatische interpunctie** in. Zeg een korte Nederlandse zin om te testen of punten en komma's correct worden geplaatst.

## Veelvoorkomende fouten

- **Verkeerde toetsenbordtaal geselecteerd**: `Win + H` dicteert in de taal van het actieve toetsenbord. Staat de taalbalk op `ENG` (`en-US`), dan wordt Nederlands verkeerd herkend; schakel met `Win + Spatie` naar `NLD`.
- **Online spraakherkenning geblokkeerd via groepsbeleid**: als `AllowInputPersonalization` door een privacybeleid op `0` staat, kan cloudgebaseerd Spraakgestuurd typen weigeren te starten. Controleer met de privacyfunctionaris of cloud-dictatie is toegestaan.
- **`Add-WindowsCapability` geeft fout `0x800f0954`**: de werkplek zoekt standaard bij een interne WSUS-server die geen Features on Demand aanbiedt. Gebruik een lokale FoD-ISO met `-Source` of sta contact met Windows Update voor optionele onderdelen toe.
- **Verkeerde standaardmicrofoon geselecteerd**: na het aansluiten van een dockingstation of webcam staat vaak een gedempte microfoon als standaard invoerapparaat ingesteld.

## Controle achteraf

Verifieer dat de spraakpakketten de status `Installed` hebben en dat het systeem een actief audio-invoerapparaat herkent.

```powershell safe
# Spraakpakketstatus en beschikbare audio-eindpunten controleren
Get-WindowsCapability -Online -Name "Language.Speech~~~nl-NL~0.0.1.0" | Select-Object Name, State
Get-CimInstance -ClassName Win32_SoundDevice | Select-Object Name, Status
```

Test tot slot direct met `Win + H` in Kladblok of de gesproken Nederlandse tekst vloeiend verschijnt.

---
id: win-client-focus-sessions-klok-productiviteit
title: Focussessies en Niet storen instellen voor rustig werken en schermdelen
category: windows
subcategory: Windows 11 Beheer
description: Configureer Focussessies en automatische Niet storen-regels op Windows 11 zodat meldingen tijdens schermdelen en geconcentreerd werk automatisch worden onderdrukt.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PowerShell]
tags: [focus-sessions, niet-storen, meldingen, schermdelen, klok-app, productiviteit, windows-11, notifications, prioriteit, werkplek]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-focus-niet-storen-meldingen, windows-achtergrondrechten-apps, win-client-widgets-nieuws-taakbalk-opschonen]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens een presentatie of schermdeelsessie in Microsoft Teams wil je voorkomen dat privé- of vertrouwelijke chatmeldingen rechtsonder in beeld verschijnen. Ook bij geconcentreerd werk verstoren binnenkomende e-mailbanners de productiviteit. Windows 11 biedt hiervoor **Niet storen (Do Not Disturb)** met automatische activeringsregels en **Focussessies** via de Klok-app en het meldingencentrum. Dit artikel laat zien hoe je deze functies controleert, instelt en afstemt met prioriteitsuitzonderingen.

## Belangrijkste onderdelen en parameters

Windows 11 scheidt het tijdelijk dempen van meldingen (Niet storen) van tijdgebonden werkblokken met pauzes (Focussessies).

| Onderdeel | Locatie of URI | Functie |
| --- | --- | --- |
| Meldingen en Niet storen | `ms-settings:notifications` | Hoofdschakelaar voor Niet storen, automatische regels en prioriteitsmeldingen |
| Focus-instellingen | `ms-settings:quiethours` | Stelt standaardduur van focussessies, taakbalkbadges en knipperende apps in |
| Klok-app (Focussessies) | `Microsoft.WindowsAlarms` (`ms-clock:`) | Start een focussessie met timer, pauzes en optionele Microsoft To Do-koppeling |
| Automatisch bij schermdelen | `Niet storen automatisch inschakelen` | Activeert Niet storen zodra je een scherm dupliceert of een app op volledig scherm draait |
| Prioriteitsmeldingen | `Prioriteitsmeldingen instellen` | Laat kritieke apps (bijv. bewakingsalerts of telefoongesprekken) wel door |

## Stappenplan en commando's

Controleer eerst of de Klok-app aanwezig is op het werkstation en of toast-meldingen voor de huidige gebruiker ingeschakeld zijn.

```powershell safe
# Controleren of de Windows Klok-app (voor Focussessies) geïnstalleerd is
Get-AppxPackage -Name "Microsoft.WindowsAlarms" |
    Select-Object Name, Version, Status

# Controleren of bureaubladmeldingen (ToastEnabled) niet op gebruikersniveau zijn uitgeschakeld
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\PushNotifications" -Name "ToastEnabled" -ErrorAction SilentlyContinue
```

Open daarna rechtstreeks de relevante Windows 11-instellingenpagina's om de automatische regels en prioriteitslijst in te richten.

```powershell safe
# Instellingen voor Meldingen/Niet storen en Focus openen
Start-Process "ms-settings:notifications"
Start-Process "ms-settings:quiethours"
```

Configureer in **Instellingen > Systeem > Meldingen** de volgende zakelijke basisregels:
1. Klap **Niet storen automatisch inschakelen** open en vink aan: **Wanneer ik mijn beeldscherm dupliceer** en **Wanneer ik een app in de modus Volledig scherm gebruik**.
2. Open **Prioriteitsmeldingen instellen** en voeg alleen noodzakelijke uitzonderingen toe (bijvoorbeeld een meldkamer-app of oproepen).
3. Open **Instellingen > Systeem > Focus** en vink aan: **Niet storen inschakelen**, **Badges op taakbalk-apps verbergen** en **Knipperen van apps op de taakbalk verbergen**.
4. Start een focussessie direct vanuit het meldingencentrum (`Win + N` -> kies duur -> klik op **Focus**) of via de Klok-app (`Start-Process "ms-clock:"`).

## Voorbeeld

Hieronder zie je de uitvoer van de voorbereidende controle op een Windows 11-werkplek waarop zowel de Klok-app als systeemmeldingen correct werken.

```text output
Name                    Version        Status
----                    -------        ------
Microsoft.WindowsAlarms 11.2408.9.0    Ok

ToastEnabled : 1
PSPath       : Microsoft.PowerShell.Core\Registry::HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\PushNotifications
```

Zodra een focussessie loopt of een scherm wordt gedupliceerd, verschijnt het bel-icoon met `Zzz` rechtsonder op de taakbalk en worden nieuwe banners stil verzameld in het meldingencentrum.

## Veelvoorkomende fouten

- **Scherm delen in Teams zonder schermduplicatie**: wanneer je in Teams één venster of een uitgebreid beeldscherm deelt (niet gedupliceerd), herkent Windows dit niet altijd als *beeldscherm dupliceren*. Schakel Niet storen vóór belangrijke demo's handmatig in via `Win + N` of laat Teams zijn eigen meldingen dempen tijdens schermdelen.
- **Klok-app verwijderd tijdens image-opschoning**: als `Microsoft.WindowsAlarms` uit het standaardimage is verwijderd, werken Focussessies vanuit het meldingencentrum niet. Herstel de app via de Microsoft Store of `winget`.
- **Te veel apps in de prioriteitslijst**: als Outlook en Teams in de prioriteitslijst staan, verschijnen chat- en mailbanners alsnog tijdens schermdelen.
- **Meldingen helemaal uitschakelen in plaats van Niet storen gebruiken**: wie meldingen globaal uitzet, mist ook belangrijke systeemwaarschuwingen zoals lage accustand of herstartmeldingen.

## Controle achteraf

Controleer via het meldingencentrum (`Win + N`) of de knop **Focus** beschikbaar is en test tijdens het dupliceren van een scherm (`Win + P` -> **Dupliceren**) of het Niet storen-pictogram automatisch actief wordt.

```powershell safe
# Controleren of het pakket WindowsAlarms actief en gezond is
(Get-AppxPackage -Name "Microsoft.WindowsAlarms").Status
```

Als de status `Ok` is en meldingen tijdens een test-focussessie netjes in het meldingencentrum worden opgespaard in plaats van als pop-up te verschijnen, werkt de configuratie naar behoren.

---
id: win-client-storage-sense-onedrive-opruimen
title: Storage Sense fijnregelen voor tijdelijke bestanden en OneDrive
category: windows
subcategory: Opslag en Bestanden
description: Configureer Storage Sense op Windows 11 via register en beleid om tijdelijke bestanden op te schonen en ongebruikte OneDrive-bestanden automatisch online-only te maken.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, OneDrive, Intune]
tags: [storage-sense, opslaginzicht, onedrive, files-on-demand, schijfruimte, dehydratie, prullenbak, register, intune, windows-11]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-storage-sense-profielen-opruimen, windows-onedrive-on-demand-status, win-client-energy-saver-accubesparing-24h2]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op zakelijke laptops met een relatief kleine SSD (bijvoorbeeld 256 GB) raakt de C-schijf vaak vol door opgespaarde tijdelijke bestanden, volle prullenbakken en grote OneDrive- of SharePoint-mappen die lokaal zijn gedownload. Met **Storage Sense (Opslaginzicht)** automatiseer je het opruimen van tijdelijke bestanden en laat je ongebruikte OneDrive-bestanden na een ingesteld aantal dagen automatisch terugzetten naar *online-only* (dehydratie), zonder dat gegevens verloren gaan.

## Belangrijkste onderdelen en parameters

Storage Sense slaat gebruikersinstellingen op onder `HKCU\Software\Microsoft\Windows\CurrentVersion\StorageSense\Parameters\StoragePolicy`. Voor centraal beheer biedt Intune dezelfde opties via de **Storage CSP** (Settings Catalog).

| Registerwaarde | Intune Storage CSP-instelling | Aanbevolen zakelijke waarde | Functie |
| --- | --- | --- | --- |
| `01` | `AllowStorageSenseGlobal` | `1` | Schakelt Storage Sense globaal in |
| `2048` | `ConfigStorageSenseGlobalCadence` | `7` | Frequentie in dagen (`0` = bij weinig ruimte, `1` = dagelijks, `7` = wekelijks, `30` = maandelijks) |
| `04` | `AllowStorageSenseTemporaryFilesCleanup` | `1` | Ruimt tijdelijke bestanden en ongebruikte app-caches op |
| `08` / `256` | `ConfigStorageSenseRecycleBinCleanupThreshold` | `1` / `30` | Leegt Prullenbak-items ouder dan 30 dagen |
| `32` / `512` | `ConfigStorageSenseDownloadsCleanupThreshold` | `0` / `0` | Laat map Downloads met rust (of zet op `60` dagen na duidelijke communicatie) |
| `02` / `128` | `ConfigStorageSenseCloudContentDehydrationThreshold` | `1` / `30` | Maakt ongebruikte OneDrive-bestanden na 30 dagen weer online-only |

## Stappenplan en commando's

Bekijk eerst de huidige Storage Sense-instellingen van de gebruiker en de beschikbare schijfruimte op station `C:`.

```powershell safe
# Huidige Storage Sense-registerwaarden uitlezen
$pad = "HKCU:\Software\Microsoft\Windows\CurrentVersion\StorageSense\Parameters\StoragePolicy"
Get-ItemProperty -Path $pad -ErrorAction SilentlyContinue

# Vrije schijfruimte op C: controleren
Get-Volume -DriveLetter C | Select-Object DriveLetter,
    @{Name="GrootteGB"; Expression={[math]::Round($_.Size / 1GB, 2)}},
    @{Name="VrijGB"; Expression={[math]::Round($_.SizeRemaining / 1GB, 2)}}
```

Stel vervolgens een gebalanceerd zakelijk profiel in voor de huidige gebruiker: wekelijks draaien, tijdelijke bestanden en Prullenbak ouder dan 30 dagen opruimen, OneDrive-bestanden na 30 dagen niet openen terugzetten naar online-only, en de map `Downloads` ongemoeid laten.

```powershell change
# Storage Sense fijnregelen voor tijdelijke bestanden en OneDrive-dehydratie
$pad = "HKCU:\Software\Microsoft\Windows\CurrentVersion\StorageSense\Parameters\StoragePolicy"
if (-not (Test-Path $pad)) {
    New-Item -Path $pad -Force | Out-Null
}

Set-ItemProperty -Path $pad -Name "01" -Type DWord -Value 1      # Storage Sense aan
Set-ItemProperty -Path $pad -Name "2048" -Type DWord -Value 7    # Wekelijks uitvoeren
Set-ItemProperty -Path $pad -Name "04" -Type DWord -Value 1      # Tijdelijke bestanden opruimen
Set-ItemProperty -Path $pad -Name "08" -Type DWord -Value 1      # Prullenbak opruimen aan
Set-ItemProperty -Path $pad -Name "256" -Type DWord -Value 30    # Prullenbak na 30 dagen
Set-ItemProperty -Path $pad -Name "32" -Type DWord -Value 0      # Downloads niet automatisch verwijderen
Set-ItemProperty -Path $pad -Name "512" -Type DWord -Value 0
Set-ItemProperty -Path $pad -Name "02" -Type DWord -Value 1      # OneDrive-dehydratie aan
Set-ItemProperty -Path $pad -Name "128" -Type DWord -Value 30    # Online-only na 30 dagen niet geopend
```

Wil je controleren welke OneDrive-bestanden in een map op dit moment lokaal vastgezet (`P`), online-only (`U`) of offline (`O`) zijn? Gebruik dan `attrib`.

```cmd safe
:: Bestandsattributen in de lokale OneDrive-map bekijken (P = altijd op apparaat, U = online-only)
attrib "%OneDrive%\Documenten\*"
```

## Voorbeeld

Hieronder zie je de uitvoer van `attrib` in een gesynchroniseerde OneDrive-map.

```text output
A        O        U  C:\Users\m.dewit\OneDrive - Contoso\Documenten\Jaarverslag-2025.pdf
A        P           C:\Users\m.dewit\OneDrive - Contoso\Documenten\Werkinstructies.docx
A                    C:\Users\m.dewit\OneDrive - Contoso\Documenten\Notities.txt
```

`Jaarverslag-2025.pdf` heeft de vlaggen `O` en `U` (online-only, neemt geen lokale schijfruimte in). `Werkinstructies.docx` heeft `P` (vastgezet op dit apparaat) en wordt door Storage Sense met rust gelaten.

## Veelvoorkomende fouten

- **Map `Downloads` onverwacht opschonen**: veel medewerkers gebruiken `Downloads` als werkmap. Zet automatische opschoning van `Downloads` nooit stilletjes aan zonder voorafgaande communicatie.
- **OneDrive Files On-Demand uitgeschakeld**: als Files On-Demand niet actief is op de OneDrive-client, kan Storage Sense bestanden niet terugzetten naar online-only.
- **Bestanden met *Altijd behouden op dit apparaat* (`P`)**: bestanden die een gebruiker expliciet heeft vastgepind, worden door Storage Sense overgeslagen. Bij aanhoudend schijfruimtegebrek moet je grote vastgepinde SharePoint-bibliotheken handmatig losmaken met `attrib +U -P`.
- **Verwachten dat de schijf direct leeg is na aanpassing**: Storage Sense draait op het ingestelde schema of wanneer je handmatig op **Opslaginzicht nu uitvoeren** klikt via `ms-settings:storagesense`.

## Controle achteraf

Controleer de ingestelde waarden in het register en open eventueel de instellingenpagina om de opschoning éénmalig direct te testen.

```powershell safe
# Ingestelde Storage Sense-waarden verifiëren
Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\StorageSense\Parameters\StoragePolicy" |
    Select-Object "01", "2048", "04", "08", "256", "02", "128"
```

Wanneer alle waarden overeenkomen met het gewenste beleid en de vrije ruimte op `C:` na een handmatige run toeneemt, is Storage Sense juist afgesteld.

---
id: win-client-windows-app-sdk-winget-store
title: Win32, MSIX, UWP en PWA-apps op Windows 11 herkennen en beheren
category: windows
subcategory: Apparaatbeheer en Intune
description: Begrijp het technische verschil tussen Win32, MSIX, UWP, Windows App SDK en PWA-apps op Windows 11 en herken en beheer elk pakkettype met PowerShell en winget.
kind: reference
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, Winget, Intune]
tags: [win32, msix, uwp, pwa, windows-app-sdk, winget, microsoft-store, appx, applicatiebeheer, windows-11]
wp: [B1-K1-W3, P2-K2-W1]
related: [windows-winget-apps-veilig-beheren, windows-appx-standaardapps-verwijderen-herstellen-powershell, win-client-arm64-snapdragon-prism-emulatie]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een moderne Windows 11-werkplek draaien applicaties uit verschillende tijdperken en verpakkingsmodellen door elkaar heen: klassieke Win32-installaties (EXE/MSI), gesandboxte UWP-apps, moderne MSIX- en Windows App SDK-applicaties en webgebaseerde PWA's. Voor werkplekbeheerders is het essentieel om snel te herkennen tot welk type een applicatie behoort, omdat installatiepad, updates, rechten, verwijdering en Intune-verpakking per type sterk verschillen.

## Belangrijkste kenmerken per applicatietype

Onderstaande tabel zet de vier hoofdtypen naast elkaar, inclusief de rol van de **Windows App SDK** (de moderne opvolger van het oudere UWP-ontwikkelmodel).

| App-type | Verpakking / Runtime | Standaard installatiepad | Beheer en herkenning |
| --- | --- | --- | --- |
| **Win32 (klassiek)** | `.msi`, `.exe` (Inno, NSIS, WiX) | `C:\Program Files\` of `%LocalAppData%\Programs\` | Register (`Uninstall`), `winget` (`ARP\...`), Intune Win32 (`.intunewin`) |
| **UWP** | `.appx` / `.msix` (AppContainer-sandbox) | `C:\Program Files\WindowsApps\` | `Get-AppxPackage`, Microsoft Store, `winget` (`MSIX\...`) |
| **MSIX / Windows App SDK** | `.msix` of losse installer met WinUI 3 | `WindowsApps` (packaged) of `Program Files` (unpackaged) | Schone installatie/de-installatie zonder registervervuiling; OS-onafhankelijke UI-updates |
| **PWA (Progressive Web App)** | Edge/Chrome web-app wrapper | Profielmap van Edge/Chrome (`msedge_proxy.exe`) | Beheer via browserbeleid (Edge `WebAppInstallForceList`), niet via `WindowsApps` |

## Stappenplan en commando's

Met PowerShell en `winget` kun je in enkele seconden achterhalen welk type applicatie is geïnstalleerd en waar het uitvoerbare bestand staat.

```powershell safe
# 1. Geïnstalleerde Win32-apps (64-bit) uit het register opvragen
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*" |
    Where-Object DisplayName |
    Select-Object DisplayName, DisplayVersion, Publisher |
    Sort-Object DisplayName |
    Select-Object -First 15

# 2. Geïnstalleerde MSIX- en UWP-apps voor de huidige gebruiker opvragen
Get-AppxPackage |
    Where-Object { -not $_.IsFramework } |
    Select-Object Name, Version, InstallLocation |
    Sort-Object Name |
    Select-Object -First 15
```

Om van een actief draaiende applicatie direct te zien of het een Win32-app, een MSIX/UWP-app (`WindowsApps`) of een Edge-PWA (`msedge_proxy.exe` / `msedge.exe`) betreft, controleer je het procespad.

```powershell safe
# Type van draaiende applicaties herkennen aan het uitvoerbare pad
Get-Process |
    Where-Object { $_.Path -and $_.MainWindowTitle } |
    Select-Object Name, MainWindowTitle, Path |
    Sort-Object Name
```

Gebruik `winget list` om een gecombineerd overzicht te krijgen van Win32-apps (`ARP\...`), MSIX-pakketten (`MSIX\...`) en Microsoft Store-apps inclusief hun bron (`winget` of `msstore`).

```cmd safe
:: Gecombineerd overzicht van geïnstalleerde apps en hun pakkettype opvragen
winget list --count 20
```

## Voorbeeld

Hieronder zie je een voorbeeld van `winget list`-uitvoer waaraan je direct het verschil tussen Win32 (`ARP\`), MSIX (`MSIX\`) en Store-pakketten herkent.

```text output
Name                     Id                                     Version        Source
--------------------------------------------------------------------------------------
7-Zip 24.08 (x64)        7zip.7zip                              24.08          winget
Microsoft Teams          MSIX\MSTeams_24295.605.3225.8804_x64   24295.605.3225
Visual Studio Code       Microsoft.VisualStudioCode             1.95.3         winget
Windows Terminal         Microsoft.WindowsTerminal              1.21.2911.0    winget
```

`Microsoft Teams` draait hier als modern MSIX-pakket (Windows App SDK / WebView2), terwijl `7-Zip` een klassieke Win32-installatie is.

## Veelvoorkomende fouten

- **Proberen een MSIX- of UWP-app via `msiexec /x` te verwijderen**: MSIX/UWP-pakketten hebben geen MSI-productcode; gebruik `Remove-AppxPackage` of `winget uninstall`.
- **Rechten aanpassen op `C:\Program Files\WindowsApps`**: het handmatig overnemen van eigenaarschap op `WindowsApps` beschadigt vaak de beveiligingscontext van alle Store- en systeemapps. Beheer pakketten altijd via PowerShell, `winget` of Intune.
- **PWA's zoeken in `Get-AppxPackage`**: een via Edge geïnstalleerde web-app (zoals Outlook Web of een intranetportaal) verschijnt niet als Appx-pakket, maar staat onder de Edge-profielinstellingen en het startmenu.
- **Vergeten dat Windows App SDK-apps afhankelijk zijn van runtimepakketten**: MSIX-apps op basis van de Windows App SDK vereisen het bijbehorende frameworkpakket (`Microsoft.WindowsAppRuntime.*`), dat bij offline uitrol via Intune als afhankelijkheid moet worden meegeleverd.

## Controle achteraf

Controleer na het installeren of verwijderen van een pakket met `winget` of PowerShell of de gewenste versie actief is en of er geen dubbele installaties (bijvoorbeeld zowel een oude Win32-versie als een nieuwe MSIX-versie) naast elkaar staan.

```powershell safe
# Controleren op zowel Win32- als MSIX-vermeldingen voor een specifieke applicatie (voorbeeld: Teams)
Get-AppxPackage -Name "*Teams*" | Select-Object Name, Version
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*", "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*" -ErrorAction SilentlyContinue |
    Where-Object DisplayName -like "*Teams*" |
    Select-Object DisplayName, DisplayVersion
```

Zo weet je zeker dat er één eenduidige, goed beheerbare versie op de werkplek actief is.
