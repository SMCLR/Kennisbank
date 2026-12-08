---
id: powershell-xml-xpath-configuraties-bewerken
title: XML-configuraties uitlezen en bewerken met XPath
category: automatisering
subcategory: PowerShell
description: XML-configuratiebestanden betrouwbaar uitlezen, filteren en aanpassen met XmlDocument, Select-Xml en XPath-expressies.
kind: procedure
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Windows]
tags: [PowerShell, XML, XPath, Select-Xml, XmlDocument, configuratiebestand, appSettings, XmlNamespaceManager, web.config, automatisering, Windows]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-csv-json-xml-verwerken, powershell-foutafhandeling-try-catch, powershell-basis, powershell-html-rapport-css-mail-genereren]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel Windows-diensten, IIS-websites (`web.config`) en applicaties slaan instellingen op in XML-bestanden. Met XPath en de .NET-klasse `System.Xml.XmlDocument` lees en wijzig je gericht specifieke elementen en attributen, zonder tekstbestanden kwetsbaar met reguliere expressies te hoeven herschrijven.

## Belangrijke cmdlets en XPath-onderdelen

| Onderdeel | Functie | Typisch gebruik |
| --- | --- | --- |
| `Select-Xml` | Zoekt nodes met een XPath-query | Snel uitlezen uit bestanden of `[xml]`-objecten |
| `[xml]::new()` + `.Load()` | Laadt een XML-bestand met juiste codering | Betrouwbaar inlezen voor bewerking |
| `SelectSingleNode()` | Geeft de eerste passende node terug | Eén specifieke instelling ophalen of wijzigen |
| `SelectNodes()` | Geeft alle passende nodes terug | Meerdere regels tegelijk controleren |
| `SetAttribute()` | Past een attribuutwaarde aan of maakt deze aan | Waarde van `value` of `enabled` aanpassen |
| `XmlNamespaceManager` | Koppelt prefixen aan XML-namespaces | XPath gebruiken op bestanden met `xmlns` |

## Stap 1: XML uitlezen met XPath

Gebruik `Select-Xml` voor een snelle leesactie. Wanneer een XML-bestand een standaard namespace (`xmlns="..."`) gebruikt, geef je een prefix mee via `-Namespace`, anders levert XPath geen resultaten op.

```powershell safe
$pad = 'C:\Beheer\Config\app.config'

# Alle sleutels onder appSettings uitlezen
$resultaten = Select-Xml -Path $pad -XPath '/configuration/appSettings/add'
$resultaten.Node | Select-Object key, value

# Specifieke node filteren op attribuutwaarde
$logNode = Select-Xml -Path $pad -XPath "/configuration/appSettings/add[@key='LogLevel']"
$logNode.Node.value

# Voorbeeld met XML-namespace (zoals in .csproj of IIS-configuraties)
$ns = @{ cfg = 'urn:voorbeeld:config' }
Select-Xml -Path $pad -XPath '//cfg:Setting[@name="Timeout"]' -Namespace $ns |
    Select-Object -ExpandProperty Node
```

## Stap 2: Back-up maken en configuratie wijzigen

Maak vóór elke aanpassing een back-up met tijdstempel. Laad het bestand met `.Load()` en geef bij `.Save()` altijd een volledig pad op, omdat .NET niet de PowerShell-werkmap gebruikt.

```powershell change
$pad = 'C:\Beheer\Config\app.config'
$backup = "$pad.$(Get-Date -Format 'yyyyMMdd-HHmmss').bak"
Copy-Item -Path $pad -Destination $backup -ErrorAction Stop

$xml = [xml]::new()
$xml.PreserveWhitespace = $true
$xml.Load($pad)

$node = $xml.SelectSingleNode("/configuration/appSettings/add[@key='LogLevel']")
if ($null -eq $node) {
    $parent = $xml.SelectSingleNode('/configuration/appSettings')
    $node = $xml.CreateElement('add')
    $node.SetAttribute('key', 'LogLevel')
    [void]$parent.AppendChild($node)
}

$node.SetAttribute('value', 'Warning')
$xml.Save($pad)
Write-Output "Configuratie bijgewerkt; back-up opgeslagen als $backup"
```

## Voorbeeld

```text output
key         value
---         -----
Environment Production
LogLevel    Information

Configuratie bijgewerkt; back-up opgeslagen als C:\Beheer\Config\app.config.20261206-142510.bak
```

## Veelvoorkomende fouten

- **Relatief pad bij `.Save()`**: `$xml.Save('app.config')` schrijft naar de proceswerkmap (vaak `C:\Windows\System32`) in plaats van de huidige PowerShell-locatie. Gebruik altijd `(Resolve-Path $pad).Path` of een volledig pad.
- **Leeg resultaat door XML-namespace**: Bevat de rootnode `xmlns="..."`, dan vindt `/configuration/appSettings` niets zonder `XmlNamespaceManager` of `-Namespace`.
- **Hoofdlettergevoeligheid**: XPath is strikt hoofdlettergevoelig; `appsettings` en `appSettings` zijn verschillende namen.
- **Opmaak kwijtraken**: Zonder `$xml.PreserveWhitespace = $true` herschrijft `.Save()` inspringing en witregels, wat diffs in versiebeheer onoverzichtelijk maakt.

## Controle achteraf

Laad het bestand opnieuw in om te controleren of de XML syntactisch geldig is en de gewijzigde waarde klopt.

```powershell safe
$check = [xml]::new()
$check.Load('C:\Beheer\Config\app.config')
$check.SelectSingleNode("/configuration/appSettings/add[@key='LogLevel']").GetAttribute('value')
```
---
id: powershell-credentialmanager-secretmanagement-vault
title: Wachtwoorden en geheimen beheren met SecretManagement
category: automatisering
subcategory: PowerShell
description: Wachtwoorden, API-sleutels en aanmeldgegevens veilig opslaan en ophalen via PowerShell SecretManagement en SecretStore.
kind: procedure
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gevorderd
tech: [PowerShell, Windows]
tags: [PowerShell, SecretManagement, SecretStore, CredentialManager, kluis, vault, wachtwoorden, geheimen, Get-Secret, Set-Secret, beveiliging, automatisering]
wp: [P2-K1-W2, P2-K2-W1]
related: [powershell-secrets-credentials, powershell-foutafhandeling-try-catch, powershell-remoting-invoke-command, powershell-basis]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wachtwoorden en API-sleutels horen nooit leesbaar in scripts of configuratiebestanden te staan. Met `Microsoft.PowerShell.SecretManagement` gebruik je één uniforme set cmdlets bovenop een lokale kluis (zoals `Microsoft.PowerShell.SecretStore` of een extensie voor Windows Credential Manager, KeePass of Azure Key Vault).

## Belangrijkste cmdlets

| Cmdlet | Functie | Opmerking |
| --- | --- | --- |
| `Register-SecretVault` | Koppelt een kluis-extensie onder een naam | Gebruik `-DefaultVault` voor standaardkluis |
| `Set-SecretStoreConfiguration` | Stelt authenticatie en time-out van SecretStore in | Kies `Password` of `None` voor taken |
| `Set-Secret` | Slaat een geheim of `PSCredential` versleuteld op | Ondersteunt optionele `-Metadata` |
| `Get-Secret` | Haalt een geheim op als `SecureString` of object | Vermijd `-AsPlainText` in logs |
| `Get-SecretInfo` | Toont namen, typen en metadata zonder geheimen | Veilig voor inventarisatie |
| `Unlock-SecretStore` | Ontgrendelt de kluis voor de huidige sessie | Nodig bij wachtwoordbeveiligde kluis |
| `Test-SecretVault` | Controleert of de kluis bereikbaar en geldig is | Geeft `True` of `False` terug |

## Stap 1: Modules installeren en lokale kluis registreren

Installeer beide Microsoft-modules in gebruikerscontext (`CurrentUser`) en registreer een standaardkluis. Voor interactief beheer laat je wachtwoordauthenticatie actief; voor niet-interactieve geplande taken onder een apart serviceaccount kun je `-Interaction None` configureren met Windows DPAPI-encryptie van dat account.

```powershell change
Install-Module -Name Microsoft.PowerShell.SecretManagement -Scope CurrentUser -Force
Install-Module -Name Microsoft.PowerShell.SecretStore -Scope CurrentUser -Force

Register-SecretVault -Name LocalVault `
    -ModuleName Microsoft.PowerShell.SecretStore `
    -DefaultVault

# Interactieve kluis met wachtwoord en 15 minuten ontgrendeltijd
Set-SecretStoreConfiguration -Scope CurrentUser `
    -Authentication Password `
    -PasswordTimeout 900 `
    -Interaction Prompt `
    -Confirm:$false
```

## Stap 2: Geheimen veilig opslaan en ophalen

Sla API-tokens als `SecureString` en aanmeldgegevens als `PSCredential` op. Metadata helpt om verloopdatums en eigenaar vast te leggen zonder het geheim zelf bloot te geven.

```powershell change
$apiToken = Read-Host -Prompt 'Voer API-token in' -AsSecureString
Set-Secret -Name 'MonitoringApiToken' `
    -Secret $apiToken `
    -Metadata @{ Eigenaar = 'Beheerteam'; Verloopt = '2027-06-01' }

$cred = Get-Credential
Set-Secret -Name 'SmtpRelayAccount' `
    -Secret $cred `
    -Metadata @{ Doel = 'Rapportage-mail' }
```

Gebruik `Get-Secret` in scripts zodat wachtwoorden direct als `PSCredential` of `SecureString` worden doorgegeven.

```powershell safe
Get-SecretInfo | Select-Object Name, Type, VaultName, Metadata

$smtpCred = Get-Secret -Name 'SmtpRelayAccount'
$tokenSecure = Get-Secret -Name 'MonitoringApiToken'
Write-Output "Opgehaalde gebruiker: $($smtpCred.UserName)"
```

## Voorbeeld

```text output
Name               Type         VaultName  Metadata
----               ----         ---------  --------
MonitoringApiToken SecureString LocalVault {[Eigenaar, Beheerteam], [Verloopt, 2027-06-01]}
SmtpRelayAccount   PSCredential LocalVault {[Doel, Rapportage-mail]}

Opgehaalde gebruiker: CONTOSO\svc-rapportage
```

## Veelvoorkomende fouten

- **Gebruikersgebonden opslag vergeten**: Een kluis die onder jouw beheeraccount is geregistreerd is onzichtbaar voor `NT AUTHORITY\SYSTEM` of een ander serviceaccount in Taakplanner. Registreer en vul de kluis onder exact het uitvoerende account.
- **Vastlopend achtergrondscript**: Staat `-Interaction Prompt` aan tijdens een geplande taak, dan blijft het script hangen op een onzichtbare wachtwoordvraag.
- **Geheimen lekken via `-AsPlainText`**: Converteer alleen op het laatste moment als een externe API geen `SecureString` accepteert en schrijf de variabele nooit naar `Write-Output` of logbestanden.
- **Wachtwoord vergeten**: Een vergrendelde `SecretStore` zonder bekend wachtwoord kan niet hersteld worden; je moet deze resetten met `Reset-SecretStore`, waarbij alle opgeslagen geheimen verloren gaan.

## Controle achteraf

Verifieer dat de kluis gezond is en alle verwachte geheimen aanwezig zijn zonder waarden zichtbaar te maken.

```powershell safe
Get-SecretVault | Select-Object Name, ModuleName, IsDefault
Test-SecretVault -Name LocalVault
Get-SecretInfo -Vault LocalVault | Format-Table Name, Type, Metadata -AutoSize
```
---
id: powershell-html-rapport-css-mail-genereren
title: HTML-rapporten met CSS genereren en per e-mail verzenden
category: automatisering
subcategory: PowerShell
description: Systeemstatus verzamelen, opmaken als HTML-rapport met ingesloten CSS via ConvertTo-Html en automatisch verzenden per e-mail.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gemiddeld
tech: [PowerShell, Windows]
tags: [PowerShell, HTML, CSS, ConvertTo-Html, rapportage, reporting, e-mail, SMTP, Send-MailMessage, schijfruimte, monitoring, automatisering]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-csv-json-xml-verwerken, powershell-foutafhandeling-try-catch, powershell-xml-xpath-configuraties-bewerken, powershell-credentialmanager-secretmanagement-vault]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor dagelijkse beheerrapportages (zoals vrije schijfruimte, gestopte services of back-upstatus) is een overzichtelijk HTML-rapport veel leesbaarder dan platte tekst of CSV. Met `ConvertTo-Html` en ingesloten CSS bouw je een zelfstandig rapport dat direct in een browser of e-mailclient goed wordt weergegeven.

## Belangrijke parameters van ConvertTo-Html

| Parameter | Functie | Praktisch gebruik |
| --- | --- | --- |
| `-Title` | Stelt de paginatitel in | Tabbladtitel in de browser |
| `-Head` | Voegt inhoud toe aan de HTML-head | Ingesloten CSS-regels via een here-string |
| `-PreContent` | Plaatst HTML boven de tabel | Rapportkop en datumstempel |
| `-PostContent` | Plaatst HTML onder de tabel | Voettekst met servernaam en generator |
| `-Fragment` | Maakt alleen de tabel zonder volledige pagina | Meerdere tabellen combineren in één rapport |
| `-Property` | Bepaalt welke kolommen verschijnen | Ongewenste standaardvelden weglaten |

## Stap 1: Systeemgegevens verzamelen

Verzamel de gewenste meetwaarden in schone objecten (`PSCustomObject`), zodat de tabelkolommen direct duidelijke Nederlandse namen en afgeronde waarden krijgen.

```powershell safe
$schijven = Get-CimInstance -ClassName Win32_LogicalDisk -Filter "DriveType = 3" | ForEach-Object {
    $totaalGB = [math]::Round($_.Size / 1GB, 1)
    $vrijGB = [math]::Round($_.FreeSpace / 1GB, 1)
    $vrijPct = if ($_.Size -gt 0) { [math]::Round(($_.FreeSpace / $_.Size) * 100, 1) } else { 0 }

    [PSCustomObject]@{
        Schijf     = $_.DeviceID
        Label      = $_.VolumeName
        TotaalGB   = $totaalGB
        VrijGB     = $vrijGB
        VrijPct    = "$vrijPct %"
        Status     = if ($vrijPct -lt 15) { 'WAARSCHUWING' } else { 'OK' }
    }
}

$schijven | Format-Table -AutoSize
```

## Stap 2: HTML met CSS genereren en verzenden

Sluit CSS direct in via `-Head` zodat e-mailclients de opmaak behouden. Schrijf het rapport weg als UTF-8 en verstuur het via een interne SMTP-relay. In moderne productieomgevingen (zoals Microsoft 365) vervang je het verouderde `Send-MailMessage` bij voorkeur door `MailKit` of Microsoft Graph (`Send-MgUserMail`).

```powershell change
$css = @'
<style>
  body { font-family: Segoe UI, Arial, sans-serif; color: #1f2937; margin: 20px; }
  h1 { color: #0f4c81; font-size: 20px; }
  table { border-collapse: collapse; width: 100%; margin-top: 12px; }
  th, td { border: 1px solid #d1d5db; padding: 8px 10px; text-align: left; }
  th { background-color: #0f4c81; color: #ffffff; }
  tr:nth-child(even) { background-color: #f3f4f6; }
</style>
'@

$datum = Get-Date -Format 'yyyy-MM-dd HH:mm'
$rapportPad = "C:\Beheer\Rapporten\Schijfruimte-$(Get-Date -Format 'yyyyMMdd').html"
New-Item -Path (Split-Path $rapportPad) -ItemType Directory -Force | Out-Null

$html = $schijven | ConvertTo-Html -Title "Schijfruimterapport $env:COMPUTERNAME" `
    -Head $css `
    -PreContent "<h1>Schijfruimterapport - $env:COMPUTERNAME</h1><p>Gegenereerd op $datum</p>" `
    -PostContent "<p>Automatisch gegenereerd door beheerscript.</p>"

$html | Out-File -FilePath $rapportPad -Encoding utf8

# Verzenden via interne SMTP-relay met veilige credentials uit SecretManagement
$mailParams = @{
    From       = 'beheer@contoso.local'
    To         = 'servicedesk@contoso.local'
    Subject    = "Schijfruimterapport $env:COMPUTERNAME ($datum)"
    Body       = ($html -join "`n")
    BodyAsHtml = $true
    SmtpServer = 'smtp.contoso.local'
    Port       = 587
    UseSsl     = $true
    Credential = (Get-Secret -Name 'SmtpRelayAccount')
    Encoding   = 'UTF8'
}
Send-MailMessage @mailParams
Write-Output "Rapport opgeslagen op $rapportPad en verzonden."
```

## Voorbeeld

```text output
Schijf Label   TotaalGB VrijGB VrijPct Status
------ -----   -------- ------ ------- ------
C:     Windows    120,0   42,6 35,5 %  OK
D:     Data       500,0   58,4 11,7 %  WAARSCHUWING

Rapport opgeslagen op C:\Beheer\Rapporten\Schijfruimte-20261206.html en verzonden.
```

## Veelvoorkomende fouten

- **Array direct als `-Body` meegeven**: `ConvertTo-Html` geeft een lijst van tekstregels terug; `Send-MailMessage -Body` verwacht één string. Voeg regels daarom samen met `-join "`n"` of `Out-String`.
- **Verkeerde tekencodering**: Zonder `-Encoding UTF8` tonen tekens zoals `é` of `€` vervormd in e-mailclients of bij Windows PowerShell 5.1.
- **Externe stylesheets**: Verwijzingen naar externe `.css`-bestanden werken niet in e-mailclients en falen zodra het HTML-bestand wordt gemaild of verplaatst.
- **Geblokkeerde basisauthenticatie**: `Send-MailMessage` ondersteunt geen OAuth2 voor Microsoft 365; gebruik daarvoor een interne relay met TLS of Microsoft Graph.

## Controle achteraf

Controleer of het gegenereerde HTML-bestand aanwezig is, inhoud bevat en geldige tabelrijen (`<tr>`) heeft opgebouwd.

```powershell safe
$bestand = Get-Item "C:\Beheer\Rapporten\Schijfruimte-$(Get-Date -Format 'yyyyMMdd').html"
$rijen = (Select-String -Path $bestand.FullName -Pattern '<tr>' -AllMatches).Matches.Count
[PSCustomObject]@{ Bestand = $bestand.Name; GrootteBytes = $bestand.Length; TabelRijen = $rijen }
```
---
id: powershell-filesystemwatcher-mapmonitoring
title: Mappen realtime monitoren met FileSystemWatcher
category: automatisering
subcategory: PowerShell
description: Bestandsaanpassingen in een map realtime detecteren en automatisch verwerken met System.IO.FileSystemWatcher en Register-ObjectEvent.
kind: script
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gevorderd
tech: [PowerShell, Windows]
tags: [PowerShell, FileSystemWatcher, Register-ObjectEvent, mapmonitoring, folder monitoring, events, gebeurtenissen, automatisering, bestanden, triggers, Windows]
wp: [P2-K1-W2, B1-K2-W2]
related: [powershell-foutafhandeling-try-catch, powershell-basis, powershell-html-rapport-css-mail-genereren, powershell-xml-xpath-configuraties-bewerken]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In plaats van elke minuut een map te scannen (polling), kun je Windows direct een melding laten sturen zodra een bestand wordt aangemaakt, gewijzigd, hernoemd of verwijderd. Met de .NET-klasse `System.IO.FileSystemWatcher` en `Register-ObjectEvent` reageer je realtime op inkomende bestanden zoals imports, logbestanden of configuratiewijzigingen.

## Belangrijkste eigenschappen en gebeurtenissen

| Onderdeel | Type | Functie |
| --- | --- | --- |
| `Path` | Eigenschap | De te bewaken map (moet bestaan vóór start) |
| `Filter` | Eigenschap | Bestandsfilter, bijvoorbeeld `*.csv` of `*.*` |
| `IncludeSubdirectories` | Eigenschap | Bepaalt of submappen ook worden gemonitord |
| `NotifyFilter` | Eigenschap | Beperkt triggers tot o.a. `FileName`, `LastWrite`, `Size` |
| `InternalBufferSize` | Eigenschap | Buffergrootte in bytes (standaard 8192, verhoog bij hoge last) |
| `EnableRaisingEvents` | Eigenschap | Zet bewaking aan (`$true`) of uit (`$false`) |
| `Created`, `Changed`, `Deleted`, `Renamed` | Event | Gebeurtenissen waarop je een actie kunt koppelen |

## Stap 1: Watcher aanmaken en event koppelen

Koppel elke gewenste gebeurtenis met een unieke `-SourceIdentifier`, zodat je abonnees later eenvoudig terugvindt en schoon kunt afmelden. Gebruik `-MessageData` om configuratiewaarden zoals het logpad mee te geven aan het `-Action`-scriptblok.

```powershell change
$bewaakteMap = 'C:\Beheer\Inbox'
$logBestand  = 'C:\Beheer\Logs\mapmonitoring.log'
New-Item -Path $bewaakteMap, (Split-Path $logBestand) -ItemType Directory -Force | Out-Null

$watcher = [System.IO.FileSystemWatcher]::new($bewaakteMap, '*.csv')
$watcher.IncludeSubdirectories = $false
$watcher.NotifyFilter = [System.IO.NotifyFilters]'FileName, LastWrite'
$watcher.InternalBufferSize = 65536

$actie = {
    $pad  = $Event.SourceEventArgs.FullPath
    $type = $Event.SourceEventArgs.ChangeType
    $tijd = $Event.TimeGenerated.ToString('yyyy-MM-dd HH:mm:ss')
    $log  = $Event.MessageData

    Add-Content -Path $log -Value "$tijd [$type] $pad"
}

Register-ObjectEvent -InputObject $watcher -EventName Created `
    -SourceIdentifier 'InboxCsvCreated' -Action $actie -MessageData $logBestand | Out-Null
Register-ObjectEvent -InputObject $watcher -EventName Deleted `
    -SourceIdentifier 'InboxCsvDeleted' -Action $actie -MessageData $logBestand | Out-Null

$watcher.EnableRaisingEvents = $true
Write-Output "Mapmonitoring gestart op $bewaakteMap"
```

## Stap 2: Abonnees beheren en netjes opruimen

Event-abonnees blijven actief zolang de PowerShell-sessie openstaat. Stop de bewaking daarom altijd netjes met `Unregister-Event` en `.Dispose()`.

```powershell change
$watcher.EnableRaisingEvents = $false
Unregister-Event -SourceIdentifier 'InboxCsvCreated' -ErrorAction SilentlyContinue
Unregister-Event -SourceIdentifier 'InboxCsvDeleted' -ErrorAction SilentlyContinue
Get-Job -Name 'InboxCsv*' -ErrorAction SilentlyContinue | Remove-Job -Force
$watcher.Dispose()
Write-Output 'Mapmonitoring gestopt en opgeruimd.'
```

## Voorbeeld

```text output
Mapmonitoring gestart op C:\Beheer\Inbox
2026-12-06 14:40:12 [Created] C:\Beheer\Inbox\mutaties-20261206.csv
2026-12-06 14:41:05 [Deleted] C:\Beheer\Inbox\mutaties-20261206.csv
Mapmonitoring gestopt en opgeruimd.
```

## Veelvoorkomende fouten

- **Bestand nog vergrendeld bij `Created`**: Zodra een groot bestand begint te kopiëren vuurt `Created` al af terwijl het schrijven nog loopt. Controleer in de verwerking eerst met een kleine vertraging of het bestand exclusief geopend kan worden.
- **Dubbele `Changed`-events**: Eén opslagactie kan meerdere bestandsupdates veroorzaken. Beperk `NotifyFilter` of bouw een korte debounce-controle in.
- **Gemiste bestanden bij bulkacties**: De standaardbuffer van 8 KB loopt vol bij honderden gelijktijdige bestanden. Vergroot `InternalBufferSize` (tot 64 KB) en registreer eventueel het `Error`-event.
- **Sessie wordt gesloten**: Een `FileSystemWatcher` leeft alleen binnen de lopende PowerShell-sessie. Voor permanente bewaking draai je het script als Windows-service of met een gecontroleerde lus in een achtergrondtaak.

## Controle achteraf

Controleer actieve event-abonnees en bekijk de laatste regels van het logbestand om te verifiëren dat nieuwe bestanden zijn vastgelegd.

```powershell safe
Get-EventSubscriber | Select-Object SubscriptionId, SourceIdentifier, EventName
Get-Content -Path 'C:\Beheer\Logs\mapmonitoring.log' -Tail 10
```
---
id: powershell-remoting-jea-session-configurations
title: Beperkte beheertaken inrichten met PowerShell JEA
category: automatisering
subcategory: PowerShell
description: Just Enough Administration (JEA) inrichten met role capabilities en session configurations om externe beheertaken veilig te delegeren.
kind: procedure
platform: Windows PowerShell 5.1 / PowerShell 7
difficulty: gevorderd
tech: [PowerShell, Windows]
tags: [PowerShell, JEA, Just Enough Administration, WinRM, remoting, Role Capability, Session Configuration, New-PSRoleCapabilityFile, Register-PSSessionConfiguration, least privilege, beveiliging]
wp: [P2-K2-W1, P2-K1-W2]
related: [powershell-remoting-invoke-command, powershell-secrets-credentials, powershell-credentialmanager-secretmanagement-vault, powershell-foutafhandeling-try-catch]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Just Enough Administration (JEA) geef je servicedeskmedewerkers of automatiseringsaccounts via PowerShell Remoting toegang tot exact omschreven commando's en parameters, zonder hen lid te maken van lokale Administrators. De opdrachten draaien onder een tijdelijk virtueel administratoraccount en alle acties worden gelogd in transcripts.

## Onderdelen van een JEA-configuratie

| Onderdeel | Bestandstype / Cmdlet | Functie |
| --- | --- | --- |
| Role Capability | `.psrc` (`New-PSRoleCapabilityFile`) | Bepaalt welke cmdlets, functies en parameters zichtbaar zijn |
| Session Configuration | `.pssc` (`New-PSSessionConfigurationFile`) | Koppelt groepen aan rollen, virtueel account en transcriptmap |
| Virtueel account | `RunAsVirtualAccount = $true` | Voert toegestane commando's verhoogd uit zonder vaste adminrechten |
| Validatie | `Test-PSSessionConfigurationFile` | Controleert syntaxis van het `.pssc`-bestand vóór registratie |
| Registratie | `Register-PSSessionConfiguration` | Publiceert het JEA-eindpunt in WinRM |
| Rechteninspectie | `Get-PSSessionCapability` | Toont exact welke commando's een gebruiker in het eindpunt krijgt |

## Stap 1: Role Capability-bestand (.psrc) aanmaken

Plaats een `.psrc`-bestand altijd in een `RoleCapabilities`-submap binnen een geldige PowerShell-module (onder `C:\Program Files\WindowsPowerShell\Modules`). In dit voorbeeld mag de rol alleen de Print Spooler-service bekijken en herstarten.

```powershell admin change
$modulePad = 'C:\Program Files\WindowsPowerShell\Modules\JeaPrintBeheer'
$rolePad   = Join-Path $modulePad 'RoleCapabilities'
New-Item -Path $rolePad -ItemType Directory -Force | Out-Null

# Leeg modulemanifest is vereist voor JEA-roldetectie
New-ModuleManifest -Path (Join-Path $modulePad 'JeaPrintBeheer.psd1') `
    -RootModule 'JeaPrintBeheer.psm1'
New-Item -Path (Join-Path $modulePad 'JeaPrintBeheer.psm1') -ItemType File -Force | Out-Null

New-PSRoleCapabilityFile -Path (Join-Path $rolePad 'PrintOperator.psrc') `
    -VisibleCmdlets @(
        @{ Name = 'Get-Service'; Parameters = @{ Name = 'Name'; ValidateSet = 'Spooler' } },
        @{ Name = 'Restart-Service'; Parameters = @{ Name = 'Name'; ValidateSet = 'Spooler' } }
    )
```

## Stap 2: Session Configuration (.pssc) aanmaken en registreren

Maak het `.pssc`-bestand aan met `SessionType RestrictedRemoteServer`, schakel `RunAsVirtualAccount` en transcript-logging in, valideer het bestand en registreer het eindpunt. Let op: `Register-PSSessionConfiguration` herstart de WinRM-service kortstondig.

```powershell admin change
$jeaMap = 'C:\Beheer\JEA'
$transcriptMap = 'C:\Beheer\JEA\Transcripts'
New-Item -Path $jeaMap, $transcriptMap -ItemType Directory -Force | Out-Null

$psscPad = Join-Path $jeaMap 'PrintBeheer.pssc'
New-PSSessionConfigurationFile -Path $psscPad `
    -SessionType RestrictedRemoteServer `
    -RunAsVirtualAccount `
    -TranscriptDirectory $transcriptMap `
    -RoleDefinitions @{
        'CONTOSO\GG-Servicedesk' = @{ RoleCapabilities = 'PrintOperator' }
    }

if (Test-PSSessionConfigurationFile -Path $psscPad) {
    Register-PSSessionConfiguration -Name 'PrintBeheer' -Path $psscPad -Force
}
```

## Stap 3: Eindpunt testen met een beperkte gebruiker

Test eerst lokaal met `Get-PSSessionCapability` welke commando's een lid van `CONTOSO\GG-Servicedesk` ontvangt, en test daarna een externe aanroep via `Invoke-Command -ConfigurationName`.

```powershell safe
Get-PSSessionCapability -ConfigurationName 'PrintBeheer' -Username 'CONTOSO\j.devries'

Invoke-Command -ComputerName 'PRT-SRV01' -ConfigurationName 'PrintBeheer' -ScriptBlock {
    Get-Service -Name 'Spooler'
    Restart-Service -Name 'Spooler' -PassThru
}
```

## Voorbeeld

```text output
CommandType Name            Version Source
----------- ----            ------- ------
Function    Get-Service
Function    Restart-Service

Status   Name    DisplayName
------   ----    -----------
Running  Spooler Print Spooler
```

## Veelvoorkomende fouten

- **Role Capability niet gevonden**: Het `.psrc`-bestand staat niet in `Modules\<ModuleNaam>\RoleCapabilities` of er ontbreekt een bijbehorend `.psd1`-manifest.
- **WinRM-sessies verbroken tijdens registratie**: `Register-PSSessionConfiguration` herstart de WinRM-service; voer dit niet zonder aankondiging uit tijdens lopende externe beheertaken.
- **Te ruime cmdlet-toegang**: Het toestaan van generieke cmdlets zoals `Invoke-Expression`, `Start-Process` of onbeperkte `Set-Item` ondermijnt het volledige least-privilege-model.
- **Geen schrijfrechten op transcriptmap**: Controleer dat de map bestaat en beveiligd is, zodat beheerders wel audits kunnen lezen maar gewone gebruikers geen logs kunnen wissen.

## Controle achteraf

Verifieer dat het JEA-eindpunt geregistreerd is en dat transcripts daadwerkelijk worden weggeschreven na een testsessie.

```powershell admin
Get-PSSessionConfiguration -Name 'PrintBeheer' | Select-Object Name, RunAsVirtualAccount, Enabled
Get-ChildItem -Path 'C:\Beheer\JEA\Transcripts' | Sort-Object LastWriteTime -Descending | Select-Object -First 5 Name, LastWriteTime
```
