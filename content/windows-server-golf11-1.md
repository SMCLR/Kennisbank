---
id: windows-server-edities-standard-datacenter-ltsc
title: Windows Server-edities (Essentials, Standard, Datacenter) en servicingkanalen LTSC en Annual Channel
category: windows-server
subcategory: basis en installatie
description: Overzicht van de Windows Server-edities, hun virtualisatierechten en het verschil in ondersteuning tussen LTSC en Annual Channel.
kind: reference
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, Hyper-V, Licenties]
tags: [editie, standard, datacenter, essentials, ltsc, annual channel]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor je een server bestelt of installeert, kies je een editie en een servicingkanaal. Die keuze bepaalt hoeveel virtuele machines je mag draaien, welke functies beschikbaar zijn en hoe lang je beveiligingsupdates krijgt.

## Edities

| Eigenschap | Essentials | Standard | Datacenter |
| --- | --- | --- | --- |
| Doelgroep | Kleine organisaties | Fysieke of licht gevirtualiseerde servers | Sterk gevirtualiseerde omgevingen |
| Grenzen | 25 gebruikers, 50 apparaten, 10 cores | Core-licenties plus CAL's | Core-licenties plus CAL's |
| Windows Server-VM's | Niet bedoeld als virtualisatieplatform | 2 per volledig gelicentieerde server | Onbeperkt |
| Storage Spaces Direct | Nee | Nee | Ja |
| Software-Defined Networking | Nee | Nee | Ja |
| Storage Replica | Nee | Beperkt (één partnerschap, volume tot 2 TB) | Onbeperkt |

Essentials wordt via hardwareleveranciers (OEM) verkocht en vraagt geen CAL's. Bij Standard en Datacenter licentieer je alle fysieke cores, met minimaal 8 per processor en 16 per server. Wil je met Standard meer dan twee VM's, dan licentieer je alle cores nogmaals per extra paar VM's. Bij veel VM's is Datacenter daarom goedkoper.

Daarnaast bestaat **Datacenter: Azure Edition**, bedoeld voor Azure en Azure Local.

## Servicingkanalen

| Kenmerk | LTSC | Annual Channel |
| --- | --- | --- |
| Nieuwe versie | Elke 2 tot 3 jaar | Jaarlijks |
| Ondersteuning | 5 jaar mainstream plus 5 jaar extended | 18 maanden mainstream plus 6 maanden extended |
| Installatie | Server Core of Desktop Experience | Alleen Server Core |
| Typisch gebruik | Domeincontrollers, fileservers, applicatieservers | Containerhosts |

Kies voor gewone infrastructuur LTSC. Annual Channel past alleen als je nieuwe containerfuncties snel nodig hebt en jaarlijks opnieuw kunt uitrollen.

## Controle achteraf

Controleer welke editie en welk installatietype een bestaande server heeft:

```powershell safe
Get-ComputerInfo -Property WindowsProductName, WindowsEditionId, WindowsInstallationType
DISM /Online /Get-CurrentEdition
```

Leg editie, aantal gelicentieerde cores, aantal VM's en de einddatum van ondersteuning vast in de documentatie. Controleer die einddatum op de lifecyclepagina van Microsoft.

---
id: windows-server-installatie-core-vs-desktop-experience
title: Windows Server installeren: kiezen tussen Server Core en Desktop Experience
category: windows-server
subcategory: basis en installatie
description: Installeer Windows Server vanaf installatiemedia en maak vooraf een onderbouwde keuze tussen Server Core en Desktop Experience.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, Server Core, PowerShell]
tags: [installatie, server core, desktop experience, iso, setup]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je installeert een server in de variant die past bij zijn rol. Let op: na de installatie kun je niet wisselen tussen Server Core en Desktop Experience. Wil je toch de andere variant, dan installeer je opnieuw en migreer je de rollen.

## De keuze

| Criterium | Server Core | Desktop Experience |
| --- | --- | --- |
| Bediening | `sconfig`, PowerShell, extern beheer | Volledige grafische omgeving |
| Minimaal geheugen | 512 MB | 2 GB |
| Aanvalsoppervlak en updates | Kleiner | Groter |
| Geschikt voor | AD DS, DNS, DHCP, bestandsserver, Hyper-V | Toepassingen die een GUI eisen, RD Session Host |

Vraag bij de leverancier van een toepassing na of Server Core wordt ondersteund. De opgegeven minima zijn laag; reken in productie ruimer.

## Stappenplan

1. Controleer de eisen: 64-bits processor van minimaal 1,4 GHz en minimaal 32 GB schijfruimte.
2. Start op vanaf de ISO of USB-stick.
3. Kies taal en toetsenbordindeling en start de installatie.
4. Kies de editie. De variant zonder de toevoeging **Desktop Experience** is Server Core.
5. Accepteer de licentievoorwaarden en kies, als daarom wordt gevraagd, een aangepaste (schone) installatie.
6. Selecteer de doelschijf.
7. Stel na de herstart het wachtwoord van de lokale Administrator in.

> Waarschuwing: het verwijderen of formatteren van partities in stap 6 wist alle gegevens. Controleer of je de juiste schijf kiest en of er een back-up is.

## Basisinrichting

Op Server Core start na aanmelding `sconfig`. Je kunt ook PowerShell gebruiken:

```powershell change admin
Get-NetAdapter
New-NetIPAddress -InterfaceAlias "Ethernet" -IPAddress 192.168.10.20 -PrefixLength 24 -DefaultGateway 192.168.10.1
Set-DnsClientServerAddress -InterfaceAlias "Ethernet" -ServerAddresses 192.168.10.10
Rename-Computer -NewName "SRV-FS01" -Restart
```

## Controle achteraf

```powershell safe
Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion' |
    Select-Object ProductName, InstallationType
Get-NetIPConfiguration
```

`InstallationType` toont `Server Core` of `Server` (Desktop Experience). Controleer daarna of de computernaam klopt, extern beheer werkt en Windows Update is uitgevoerd.

---
id: windows-server-evaluatie-naar-volledige-editie-set-edition
title: Evaluatieversie van Windows Server omzetten naar een volledige editie met DISM /Set-Edition
category: windows-server
subcategory: licenties en activering
description: Zet een evaluatie-installatie van Windows Server met DISM om naar een gelicentieerde editie zonder opnieuw te installeren.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, DISM, slmgr]
tags: [evaluatie, set-edition, dism, activering, productsleutel]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een proefserver die in productie gaat, hoeft niet opnieuw geïnstalleerd te worden. Met DISM zet je de evaluatie-editie om; rollen, gegevens en instellingen blijven staan.

## Beperkingen vooraf

- Een domeincontroller kun je niet omzetten. Installeer een extra domeincontroller met een volledige editie, verplaats de FSMO-rollen en degradeer de evaluatieserver.
- Standard Evaluation kan naar Standard of Datacenter; Datacenter Evaluation alleen naar Datacenter.
- Server Core blijft Server Core, Desktop Experience blijft Desktop Experience.
- Maak eerst een back-up. Terugzetten naar de evaluatie-editie kan niet.

## Stappenplan

Open een opdrachtprompt of PowerShell als administrator en bekijk de huidige editie, de resterende proeftijd en de mogelijke doeledities.

```powershell safe
DISM /Online /Get-CurrentEdition
DISM /Online /Get-TargetEditions
cscript //nologo C:\Windows\System32\slmgr.vbs /dlv
```

Een evaluatie-installatie toont bijvoorbeeld `ServerStandardEval`. Gebruik als doel een naam uit de lijst, zoals `ServerStandard` of `ServerDatacenter`.

```powershell change admin
DISM /Online /Set-Edition:ServerStandard /ProductKey:<productsleutel> /AcceptEula
```

Vul de sleutel in die bij je licentievorm past:

| Activering | Sleutel |
| --- | --- |
| Retail of MAK | Je eigen sleutel |
| KMS of Active Directory-activering | De door Microsoft gepubliceerde KMS-clientsleutel (GVLK) van die editie |

Herstart de server wanneer DISM daarom vraagt. Plan hiervoor een onderhoudsvenster, want de omzetting kan enige tijd duren.

Gebruik niet eerst `slmgr /ipk` op een evaluatieversie: de editie moet met DISM worden omgezet.

## Activeren

```powershell change admin
cscript //nologo C:\Windows\System32\slmgr.vbs /ato
```

## Controle achteraf

```powershell safe
DISM /Online /Get-CurrentEdition
cscript //nologo C:\Windows\System32\slmgr.vbs /dlv
cscript //nologo C:\Windows\System32\slmgr.vbs /xpr
```

De editie mag niet meer op `Eval` eindigen en de licentiestatus hoort geactiveerd te zijn. Controleer daarna of de services en rollen starten en leg de licentie vast in het beheerregister.

---
id: windows-server-server-manager-servergroepen-bpa
title: Server Manager: meerdere servers toevoegen, servergroepen maken en de Best Practices Analyzer gebruiken
category: windows-server
subcategory: beheertools
description: Beheer meerdere servers vanuit Server Manager, groepeer ze en controleer hun rollen met de Best Practices Analyzer.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, Server Manager, PowerShell, WinRM]
tags: [server manager, servergroep, bpa, best practices analyzer, extern beheer]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vanuit één console zie je de status van meerdere servers, installeer je rollen op afstand en spoor je afwijkingen van aanbevolen instellingen op.

## Servers toevoegen

1. Open Server Manager en kies **Manage > Add Servers**.
2. Zoek in het tabblad **Active Directory** of **DNS**, of importeer een tekstbestand met servernamen.
3. Voeg de servers toe aan de selectie en bevestig.
4. Controleer onder **All Servers** de kolom met de beheerstatus.

Extern beheer staat op Windows Server standaard aan. Is het uitgeschakeld, voer dan op de doelserver uit:

```powershell change admin
Enable-PSRemoting -Force
```

Buiten een domein moet de beheerserver het doel ook vertrouwen (`TrustedHosts`) en geef je referenties op via rechtsklik, **Manage As**. Beperk `TrustedHosts` tot specifieke namen. Server Manager kan geen servers met een nieuwere Windows-versie dan de beheermachine beheren.

## Servergroepen maken

Kies **Manage > Create Server Group**, geef een naam op (bijvoorbeeld `Fileservers`) en voeg de servers toe. De groep verschijnt in het navigatiedeelvenster, met eigen tegels voor events, services en prestaties. De lijst hoort bij je gebruikersprofiel; een collega ziet je groepen niet.

## Best Practices Analyzer

Open een rol in het navigatiedeelvenster, zoek de tegel **Best Practices Analyzer** en kies **Tasks > Start BPA Scan**. In PowerShell, op de server met de rol:

```powershell safe
Get-BpaModel | Select-Object Id, LastScanTime
Invoke-BpaModel -ModelId Microsoft/Windows/FileServices
Get-BpaResult -ModelId Microsoft/Windows/FileServices |
    Where-Object Severity -ne 'Information' |
    Select-Object ResultNumber, Severity, Title, Resolution |
    Format-List
```

| Ernst | Betekenis |
| --- | --- |
| Error | Voldoet niet; problemen zijn te verwachten |
| Warning | Kan onder omstandigheden problemen geven |
| Information | Voldoet aan de aanbeveling |

Een bewuste afwijking kun je in de resultaten uitsluiten (**Exclude Result**). Noteer dan waarom.

## Controle achteraf

Voer na het herstellen de scan opnieuw uit en controleer dat de melding verdwenen is. Kijk in Server Manager of alle servers bereikbaar zijn en vernieuw de weergave. BPA geeft advies: beoordeel elke aanbeveling voordat je een productie-instelling wijzigt.

---
id: windows-server-adac-powershell-history-viewer
title: Active Directory Administrative Center (ADAC) en de PowerShell History Viewer gebruiken
category: windows-server
subcategory: active directory
description: Beheer AD-objecten in ADAC en gebruik de PowerShell History Viewer om de bijbehorende cmdlets te leren en hergebruiken.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Active Directory, ADAC, PowerShell]
tags: [adac, dsac, powershell history, cmdlets, objectbeheer]
wp: [B1-K1-W2, P2-K1-W2]
status: general
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

ADAC is een grafische beheerconsole die op de Active Directory-module voor PowerShell is gebouwd. Elke wijziging die je klikt, wordt als cmdlet getoond. Zo leer je de syntaxis en kun je een handeling later in een script herhalen.

## Starten

Op een domeincontroller of beheerserver met de AD-beheertools start je ADAC met `dsac.exe`. Ontbreekt het onderdeel:

```powershell change admin
Install-WindowsFeature RSAT-AD-AdminCenter, RSAT-AD-PowerShell
```

## Veelgebruikte onderdelen

| Onderdeel | Gebruik |
| --- | --- |
| Overview | Snel een wachtwoord resetten en globaal zoeken |
| Navigatiedeelvenster | Door domeinen en OU's bladeren (lijst- of boomweergave) |
| Global Search | Zoeken met criteria, bijvoorbeeld uitgeschakelde accounts |
| System > Password Settings Container | Fine-grained password policies beheren |
| Enable Recycle Bin | AD-prullenbak inschakelen (niet meer terug te draaien) |

## History Viewer gebruiken

1. Klik onderaan het venster op **Windows PowerShell History** om het paneel uit te klappen.
2. Klik eventueel op **Start Task** voor je begint, om je handelingen onder één taaknaam te groeperen.
3. Maak of wijzig een object, bijvoorbeeld een nieuwe gebruiker in een test-OU.
4. Kies **End Task**.
5. Selecteer de regels en kies **Copy**.

Met **Show All** zie je ook de leescommando's die ADAC op de achtergrond uitvoert.

## Hergebruiken in een script

ADAC schrijft parameters in de vorm `-Naam:"waarde"`. Maak de regels algemeen: vervang vaste namen door variabelen, haal `-Server:` weg als je niet aan één domeincontroller gebonden wilt zijn en test met `-WhatIf`.

```powershell change admin
$gebruikers = "jdevries", "pbakker"
foreach ($naam in $gebruikers) {
    Set-ADUser -Identity $naam -Department "Financien" -WhatIf
}
```

Haal `-WhatIf` pas weg als de uitvoer klopt.

## Controle achteraf

```powershell safe
Get-ADUser -Identity jdevries -Properties Department, whenChanged |
    Select-Object Name, Department, whenChanged
```

De geschiedenis blijft niet bewaard nadat je ADAC sluit. Sla nuttige cmdlets dus direct op in een scriptbestand en zet er geen wachtwoorden in.

---
id: windows-server-ad-basismap-profielpad-aanmeldtijden
title: AD-gebruikersaccounts: basismap, profielpad, aanmeldtijden en werkstationbeperkingen instellen
category: windows-server
subcategory: active directory
description: Stel basismap, profielpad, aanmeldtijden en toegestane werkstations in via de console en PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Active Directory, PowerShell, NTFS]
tags: [homedirectory, profilepath, logonhours, userworkstations, set-aduser]
wp: [B1-K1-W2, P2-K1-W2]
status: general
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je bepaalt waar een gebruiker bestanden en profiel opslaat, en wanneer en vanaf welke computers hij mag aanmelden.

## In de console (dsa.msc)

| Eigenschap | Attribuut | Plaats in de eigenschappen |
| --- | --- | --- |
| Basismap | `homeDirectory`, `homeDrive` | Tabblad **Profile**, Home folder, Connect |
| Profielpad | `profilePath` | Tabblad **Profile** |
| Aanmeldtijden | `logonHours` | Tabblad **Account**, Logon Hours |
| Werkstations | `userWorkstations` | Tabblad **Account**, Log On To |

Vul je de basismap in de console in, dan wordt de map meestal direct met rechten aangemaakt. PowerShell vult alleen het attribuut.

## Basismap en profielpad met PowerShell

```powershell change admin
$u = "jdevries"
New-Item -ItemType Directory -Path "\\SRV-FS01\Home$\$u"
icacls "\\SRV-FS01\Home$\$u" /grant "CONTOSO\${u}:(OI)(CI)M"
Set-ADUser $u -HomeDrive "H:" -HomeDirectory "\\SRV-FS01\Home$\$u" -ProfilePath "\\SRV-FS01\Profiles$\$u"
```

Zet geen achtervoegsel zoals `.V6` in het profielpad; Windows voegt dat zelf toe aan de map.

## Werkstations en aanmeldtijden

`logonHours` is een reeks van 21 bytes: één bit per uur van de week, beginnend op zondag 00:00 UTC. Dit voorbeeld staat maandag tot en met vrijdag van 07:00 tot 19:00 toe, gerekend in wintertijd.

```powershell change admin
Set-ADUser jdevries -LogonWorkstations "PC-FIN01,PC-FIN02"

$offset = [int][TimeZoneInfo]::Local.BaseUtcOffset.TotalHours
$uren = New-Object byte[] 21
foreach ($dag in 1..5) {
    foreach ($uur in 7..18) {
        $bit = ($dag * 24 + $uur - $offset + 168) % 168
        $i = [int][math]::Floor($bit / 8)
        $uren[$i] = $uren[$i] -bor (1 -shl ($bit % 8))
    }
}
Set-ADUser jdevries -Replace @{logonHours = $uren}
```

In de zomertijd schuift dit venster een uur op. Aanmeldtijden melden een lopende Windows-sessie niet vanzelf af.

## Controle achteraf

```powershell safe
Get-ADUser jdevries -Properties HomeDirectory, HomeDrive, ProfilePath, LogonWorkstations, logonHours |
    Format-List HomeDirectory, HomeDrive, ProfilePath, LogonWorkstations, logonHours
```

Controleer de uren in het venster **Logon Hours** en test met een testaccount: aanmelden op een toegestane en een niet-toegestane computer, en of schijf H: verschijnt.

---
id: windows-server-smb-open-bestanden-sessies-sluiten
title: Open bestanden en SMB-sessies op een fileserver bekijken en sluiten
category: windows-server
subcategory: bestandsdiensten
description: Spoor met fsmgmt.msc en PowerShell vergrendelde bestanden en hangende SMB-sessies op en geef ze gecontroleerd vrij.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, SMB, PowerShell]
tags: [fsmgmt, get-smbopenfile, close-smbsession, bestandsvergrendeling, fileserver]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker meldt dat een bestand "in gebruik" is. Je zoekt op de fileserver wie het open heeft en geeft alleen dat bestand vrij, zonder anderen te storen.

## Grafisch met fsmgmt.msc

Start `fsmgmt.msc` als administrator op de fileserver, of verbind vanuit de console met een andere computer.

| Map | Toont | Actie |
| --- | --- | --- |
| Shares | Gedeelde mappen en aantal verbindingen | Controleren welke map het betreft |
| Sessions | Gebruikers, computers, inactieve tijd | Sessie sluiten |
| Open Files | Bestanden, gebruiker, aantal vergrendelingen | Open bestand sluiten |

## Met PowerShell

Zoek eerst het bestand en de bijbehorende sessie:

```powershell safe
Get-SmbOpenFile | Where-Object Path -like "*begroting.xlsx" |
    Select-Object FileId, SessionId, ClientUserName, ClientComputerName, Locks, Path

Get-SmbSession | Select-Object SessionId, ClientUserName, ClientComputerName, NumOpens, SecondsIdle
```

## Veilig vrijgeven

1. Neem contact op met de gebruiker en vraag het bestand op te slaan en te sluiten.
2. Reageert niemand, overleg dan met de eigenaar van de gegevens.
3. Sluit eerst alleen het bestand.
4. Sluit pas de hele sessie als de computer vastloopt of niet meer bestaat.

> Waarschuwing: gedwongen sluiten kan niet-opgeslagen wijzigingen verloren laten gaan.

Vervang de nummers door de waarden uit de zoekopdracht; PowerShell vraagt om bevestiging.

```powershell danger admin
Close-SmbOpenFile -FileId 4415226383413
```

```powershell danger admin
Close-SmbSession -SessionId 4415226380341
```

Een client kan na het sluiten automatisch opnieuw verbinden en het bestand weer openen. Sluit dan ook de toepassing op die werkplek.

## Controle achteraf

```powershell safe
Get-SmbOpenFile | Where-Object Path -like "*begroting.xlsx"
```

Geen uitvoer betekent dat er geen open verwijzing meer is. Laat de melder het bestand opnieuw openen en noteer in het ticket wie het vasthield en wat je hebt gesloten. Komt het steeds terug, onderzoek dan of een back-upprogramma, virusscanner of vastgelopen werkplek de oorzaak is.
