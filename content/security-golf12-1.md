---
id: sec-fin-passkey-fido2-phishing-resistant-mfa
title: Phishing-bestendige MFA met FIDO2/WebAuthn Passkeys: werking, oorsprongbinding en uitrol
category: security
subcategory: Identiteit en Toegangsbeheer
description: Leer hoe FIDO2/WebAuthn Passkeys phishing-aanvallen zoals Adversary-in-the-Middle blokkeren door cryptografische oorsprongbinding en hoe je ze uitrolt in Microsoft Entra ID.
kind: procedure
platform: Windows 10/11 / Entra ID / Cross-platform
difficulty: gemiddeld
tech: [Security, FIDO2, WebAuthn, Entra ID, Windows]
tags: [fido2, webauthn, passkeys, phishing-resistant-mfa, entra-id, origin-binding, aaguid, authentication-strength, yubikey, mfa]
wp: [P2-K2-W1, P2-K2-W2]
related: [mfa-fatigue-push-bombing-number-matching, adversary-in-the-middle-phishing, sec-fin-token-theft-cae-continuous-access]
status: practice
errorcodes: []
source: NCSC-NL en OWASP Security Guidelines | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele multifactorauthenticatie zoals SMS-codes, TOTP-apps en pushmeldingen biedt geen volledige bescherming tegen moderne Adversary-in-the-Middle (AiTM) phishingproxies. Een aanvaller onderschept het wachtwoord én de eenmalige code in real time. Met FIDO2/WebAuthn Passkeys wordt elke aanmelding cryptografisch gebonden aan het exacte domein (de *origin*) van de legitieme dienst. Hierdoor werkt een passkey simpelweg niet op een nagebootste phishingsite, zelfs niet wanneer de gebruiker op de neplink klikt.

## Werking en belangrijkste onderdelen

Bij registratie genereert de authenticator (bijvoorbeeld een hardwarematige FIDO2-sleutel, Windows Hello for Business of een gesynchroniseerde passkey) een asymmetrisch sleutelpaar per website. De privésleutel verlaat het apparaat nooit; alleen de publieke sleutel wordt bij de identity provider opgeslagen.

| Onderdeel | Functie | Beveiligingswaarde |
| --- | --- | --- |
| Relying Party ID (RP ID) | Domeinnaam waaraan de sleutel is gekoppeld (bijv. `login.microsoftonline.com`) | Voorkomt gebruik van de credential op lookalike-domeinen |
| Origin Binding (`clientDataJSON`) | Browser tekent de exacte URL-oorsprong mee in de challenge | Blokkeert AiTM-reverse-proxies volledig |
| User Verification (UV) | Lokale verificatie via biometrie of pincode op de authenticator | Zorgt voor echte tweede factor (bezit + kennis/biometrie) |
| Attestation & AAGUID | Cryptografisch bewijs van merk en model van de hardware-sleutel | Laat beheerders alleen goedgekeurde FIDO2-sleutels toestaan |
| Discoverable Credential | Opslag van gebruikersmetadata op de sleutel zelf (resident key) | Maakt wachtwoordloos aanmelden zonder gebruikersnaam mogelijk |

## Stappenplan en commando's

Schakel FIDO2-beveiligingssleutels en passkeys in binnen Microsoft Entra ID en beperk desgewenst welke modellen (op basis van AAGUID) zijn toegestaan. Gebruik hiervoor de Microsoft Graph PowerShell SDK.

```powershell change admin
# Verbind met Microsoft Graph met rechten voor authenticatiemethoden
Connect-MgGraph -Scopes "Policy.ReadWrite.AuthenticationMethod", "UserAuthenticationMethod.Read.All"

# Controleer de huidige configuratie van het FIDO2-beleid
Get-MgPolicyAuthenticationMethodPolicyAuthenticationMethodConfiguration `
    -AuthenticationMethodConfigurationId "Fido2" |
    ConvertTo-Json -Depth 6
```

Activeer FIDO2 voor een specifieke pilotgroep of voor alle gebruikers en verplicht attestation om alleen zakelijk goedgekeurde sleutels toe te laten.

```powershell change admin
# FIDO2-beleid inschakelen met attestation verplicht en self-service registratie aan
$params = @{
    "@odata.type"                    = "#microsoft.graph.fido2AuthenticationMethodConfiguration"
    state                            = "enabled"
    isSelfServiceRegistrationAllowed = $true
    isAttestationEnforced            = $true
    includeTargets                   = @(
        @{
            targetType = "group"
            id         = "all_users"
        }
    )
}

Update-MgPolicyAuthenticationMethodPolicyAuthenticationMethodConfiguration `
    -AuthenticationMethodConfigurationId "Fido2" `
    -BodyParameter $params
```

Na het inschakelen dwing je via een Conditional Access-beleid de ingebouwde **Authentication Strength** `Phishing-resistant MFA` af voor beheerrollen (Global Administrator, Security Administrator, Privileged Role Administrator) en later voor alle medewerkers.

## Voorbeeld

Hieronder zie je de uitvoer wanneer je controleert welke FIDO2-passkeys een beheerder heeft geregistreerd in Microsoft Entra ID.

```powershell safe
# Geregistreerde FIDO2-sleutels van een gebruiker opvragen
Get-MgUserAuthenticationFido2Method -UserId "beheerder@bedrijf.nl" |
    Select-Object DisplayName, Model, AaGuid, CreatedDateTime, AttestationLevel
```

```text output
DisplayName         : YubiKey 5C NFC Primair
Model               : YubiKey 5 Series with NFC
AaGuid              : 2fc0579f-8113-47ea-b116-bb5a8db9202a
CreatedDateTime     : 12-12-2026 09:14:22
AttestationLevel    : attested

DisplayName         : YubiKey 5 Nano Reserve
Model               : YubiKey 5 Series
AaGuid              : ee882879-721c-4913-9775-3dfcce97072a
CreatedDateTime     : 12-12-2026 09:18:05
AttestationLevel    : attested
```

## Veelvoorkomende fouten

- **Geen reservesleutel of herstelpad inrichten**: gebruikers raken zichzelf buitengesloten bij verlies van hun enige FIDO2-sleutel. Oplossing: registreer altijd twee fysieke sleutels per beheerder of combineer met een Temporary Access Pass (TAP) voor gecontroleerd herstel.
- **Zwakke fallback-methoden actief laten**: als SMS of pushmeldingen nog toegestaan blijven in Conditional Access, kan een aanvaller via downgrade-phishing alsnog een zwakkere methode afdwingen. Oplossing: vereis expliciet de Authentication Strength `Phishing-resistant MFA`.
- **Vergeten van WebAuthn-ondersteuning in oudere apps**: verouderde legacy-protocollen of embedded browsers ondersteunen geen WebAuthn. Oplossing: migreer naar moderne authenticatie (OAuth 2.0 / OIDC) en schakel legacy authentication volledig uit.
- **Onjuiste AAGUID-lijst bij `isAttestationEnforced`**: wanneer attestation verplicht staat maar de AAGUID van een nieuwe batch sleutels ontbreekt in de allowlist, mislukt registratie. Oplossing: test nieuwe hardware eerst in een pilotgroep en voeg de exacte AAGUID toe.

## Controle achteraf

Controleer op een Windows 10/11-werkstation met `dsregcmd` of Windows Hello for Business en Entra-koppeling actief zijn, en verifieer in de Entra ID Sign-in logs dat aanmeldingen plaatsvinden met `FIDO2 security key` of `Passkey (device-bound)` als authenticatiemethode.

```cmd safe
dsregcmd /status | findstr /I "AzureAdJoined NgcSet Fido2"
```

---
id: sec-fin-token-theft-cae-continuous-access
title: Sessietoken-diefstal beperken met Continuous Access Evaluation (CAE) en Token Protection
category: security
subcategory: Identiteit en Toegangsbeheer
description: Verminder het risico van gestolen sessietokens na infostealer- of AiTM-incidenten door Continuous Access Evaluation en Token Protection in Microsoft Entra ID te configureren.
kind: procedure
platform: Windows 10/11 / Microsoft Entra ID
difficulty: gevorderd
tech: [Security, Entra ID, Conditional Access, PowerShell]
tags: [token-theft, cae, continuous-access-evaluation, token-protection, prt, conditional-access, session-hijacking, entra-id, infostealer, mfa]
wp: [P2-K2-W1, P2-K2-W2]
related: [infostealers-sessietokens-diefstal, adversary-in-the-middle-phishing, sec-fin-passkey-fido2-phishing-resistant-mfa]
status: practice
errorcodes: []
source: NCSC-NL en OWASP Security Guidelines | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zelfs wanneer gebruikers phishing-bestendige MFA gebruiken, kunnen aanvallers via infostealers of malware op een gecompromitteerd werkstation actieve OAuth-access- en refresh-tokens stelen. Standaard blijft een gestolen access token gemiddeld 60 tot 90 minuten geldig, ook nadat een wachtwoord is gereset. Met Continuous Access Evaluation (CAE) worden sessies vrijwel direct ingetrokken bij kritieke gebeurtenissen, en met Token Protection (token binding) wordt een sessietoken cryptografisch gebonden aan het specifieke Windows-apparaat.

## Belangrijkste beschermingslagen

Het beperken van token-diefstal vereist een combinatie van snelle intrekking, apparaatbinding en strikte Conditional Access-sessiecontroles.

| Mechanisme | Werking | Beperkt risico |
| --- | --- | --- |
| Continuous Access Evaluation (CAE) | Resource-providers (Exchange, SharePoint, Teams, Graph) verwerken kritieke events bijna real-time | Verkort geldig venster na wachtwoordreset, accountblokkade of IP-wijziging |
| Strict Location Enforcement (CAE) | Blokkeert tokengebruik direct zodra het IP-adres buiten vertrouwde locaties valt | Stopt replay van gestolen tokens vanaf externe aanvallers-IP's |
| Token Protection (Sign-in sessions) | Bindt Primary Refresh Token (PRT) en refresh tokens aan de TPM van het apparaat | Maakt gekopieerde tokens onbruikbaar op een ander apparaat |
| Compliant / Hybrid Joined Device | Vereist beheerd apparaat met gezonde EDR-status voor toegang | Voorkomt tokengebruik vanaf onbeheerde privé- of aanvallerssystemen |

## Stappenplan en commando's

Controleer eerst via Microsoft Graph PowerShell de bestaande Conditional Access-beleidsregels op sessiecontroles en CAE-instellingen.

```powershell safe
# Verbinden met Microsoft Graph om Conditional Access-beleid uit te lezen
Connect-MgGraph -Scopes "Policy.Read.All", "User.ReadWrite.All"

# Overzicht van Conditional Access-regels met sessiecontroles (CAE / Sign-in frequency)
Get-MgIdentityConditionalAccessPolicy |
    Where-Object { $_.State -eq "enabled" } |
    Select-Object DisplayName,
        @{N="CAE";E={$_.SessionControls.ContinuousAccessEvaluation.Mode}},
        @{N="SignInFreq";E={$_.SessionControls.SignInFrequency.Value}},
        @{N="PersistentBrowser";E={$_.SessionControls.PersistentBrowser.Mode}} |
    Format-Table -AutoSize
```

Controleer op een Windows 10/11-werkstation of het apparaat een geldige TPM-gebonden Primary Refresh Token (PRT) heeft. Zonder geldige PRT werkt Token Protection niet.

```cmd safe
dsregcmd /status | findstr /I "AzureAdPrt DeviceAuthStatus TpmProtected"
```

Wanneer een vermoeden bestaat van een gestolen sessietoken, trek je onmiddellijk alle actieve refresh tokens en CAE-sessies van de gebruiker in via Microsoft Graph.

```powershell change admin
# Alle actieve sessies en refresh tokens van een gecompromitteerd account intrekken
$userId = "gebruiker@bedrijf.nl"
Revoke-MgUserSignInSession -UserId $userId

# Optioneel: account direct uitschakelen totdat het incident is onderzocht
Update-MgUser -UserId $userId -AccountEnabled:$false
```

Configureer vervolgens in het Microsoft Entra admin center onder **Protection > Conditional Access** een beleid voor Exchange Online en SharePoint Online met onder **Session** de optie **Require token protection for sign-in sessions** (eerst in *Report-only* modus) en zet **Customize continuous access evaluation** op **Strictly enforce location policies** voor locaties met vaste uitgaande bedrijfs-IP's.

## Voorbeeld

Hieronder zie je de verwachte uitvoer van `dsregcmd /status` op een gezond Entra-joined Windows 11-werkstation dat geschikt is voor Token Protection.

```text output
AzureAdPrt : YES
DeviceAuthStatus : SUCCESS
TpmProtected : YES
```

Bij een geslaagde intrekking via `Revoke-MgUserSignInSession` retourneert Microsoft Graph `True`, waarna CAE-geschikte diensten het gestolen access token binnen enkele minuten weigeren.

## Veelvoorkomende fouten

- **Strict Location CAE aanzetten bij thuiswerkers zonder vaste VPN**: wanneer een gebruiker wisselt tussen Wi-Fi en 4G/5G verandert het IP-adres en wordt de sessie direct afgebroken. Oplossing: pas Strict Location alleen toe op werkplekken achter vaste bedrijfs-egress-IP's of SASE/VPN-gateways.
- **Token Protection direct op alle apps afdwingen zonder pilot**: niet alle derde-partij-apps of macOS/Linux-clients ondersteunen token binding al volledig. Oplossing: start in *Report-only* modus voor Windows-clients op Exchange Online en SharePoint Online.
- **Alleen wachtwoord resetten zonder sessies in te trekken**: bij apps die nog geen CAE ondersteunen blijft een oud access token geldig tot de reguliere vervaltijd. Oplossing: voer altijd `Revoke-MgUserSignInSession` uit en blokkeer het account tijdelijk bij actieve diefstal.

## Controle achteraf

Verifieer in **Entra ID > Monitoring & health > Sign-in logs** met het filter `Is CAE token = Yes` dat sessies daadwerkelijk CAE-evaluatie gebruiken. Controleer daarnaast in het **Conditional Access Report-only**-overzicht of het Token Protection-beleid geen onverwachte fouten veroorzaakt voor legitieme Windows-gebruikers voordat je het beleid op *On* zet.

---
id: sec-fin-sigma-regels-siem-detectie
title: Leveranciersonafhankelijke SIEM-detectieregels schrijven en testen met Sigma YAML
category: security
subcategory: Detectie en Monitoring
description: Schrijf herbruikbare detectieregels in Sigma YAML en converteer ze met sigma-cli naar SIEM-specifieke queries voor onder andere Microsoft Sentinel, Splunk en Elastic.
kind: procedure
platform: Linux / Windows / SIEM
difficulty: gemiddeld
tech: [Security, Sigma, SIEM, YAML, Python]
tags: [sigma, siem, detection-engineering, yaml, kql, spl, mitre-attack, sysmon, loganalyse, soc]
wp: [P2-K2-W2, B1-K2-W2]
related: [windows-persistentie-controleren-taken-services-runkeys, sec-fin-yara-regels-malware-herkenning, sec-fin-dns-tunneling-detectie-beperken]
status: practice
errorcodes: []
source: NCSC-NL en OWASP Security Guidelines | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke SIEM-oplossing gebruikt een eigen querytaal, zoals KQL (Microsoft Sentinel), SPL (Splunk) of EQL/Lucene (Elastic). Wanneer je detectielogica direct in één platform schrijft, raak je afhankelijk van die leverancier en wordt het delen van detecties tussen teams lastig. Met Sigma beschrijf je detectieregels in één gestandaardiseerd YAML-formaat dat je geautomatiseerd vertaalt naar de gewenste SIEM-doeltaal.

## Opbouw van een Sigma-regel

Een valide Sigma-regel bestaat uit vaste secties voor metadata, logbron en detectielogica.

| Sectie | Verplicht | Omschrijving |
| --- | --- | --- |
| `title` / `id` / `status` | Ja | Leesbare naam, unieke UUID v4 en rijpheidsstatus (`experimental`, `test`, `stable`) |
| `logsource` | Ja | Definieert doelplatform en logtype (`category: process_creation`, `product: windows`) |
| `detection` | Ja | Bevat één of meer selecties, eventuele uitsluitingen (`filter_*`) en een `condition` |
| `falsepositives` | Aanbevolen | Beschrijft bekende legitieme situaties die de regel kunnen triggeren |
| `level` | Ja | Ernst van de melding: `informational`, `low`, `medium`, `high`, `critical` |
| `tags` | Aanbevolen | Koppeling naar MITRE ATT&CK-technieken, bijvoorbeeld `attack.t1059.001` |

## Stappenplan en commando's

Installeer `sigma-cli` in een Python-omgeving en voeg de gewenste backend-plugins toe (bijvoorbeeld voor Microsoft Sentinel / KQL en Splunk).

```bash safe
# sigma-cli installeren en beschikbare plugins bekijken
pip install sigma-cli
sigma plugin list

# Backends installeren voor Microsoft Sentinel (Kusto/KQL) en Splunk
sigma plugin install kusto
sigma plugin install splunk
```

Maak een eigen Sigma-regel aan, bijvoorbeeld `detect-encoded-powershell.yml`, om verdachte PowerShell-aanroepen met Base64-gecodeerde opdrachten en verborgen vensters te signaleren.

```yaml
title: Verdachte PowerShell met EncodedCommand en verborgen venster
id: 9b4d7c1e-3a28-4f10-8e52-71c9d0b4e312
status: test
description: Detecteert PowerShell-processen die verborgen draaien met een gecodeerd commando
author: SOC Team
date: 2026-12-15
tags:
    - attack.execution
    - attack.t1059.001
logsource:
    category: process_creation
    product: windows
detection:
    selection_img:
        Image|endswith:
            - '\powershell.exe'
            - '\pwsh.exe'
    selection_cli:
        CommandLine|contains|all:
            - '-enc'
            - '-w hidden'
    filter_legit:
        ParentImage|endswith: '\MonitoringAgent.exe'
    condition: selection_img and selection_cli and not filter_legit
falsepositives:
    - Beheerscripts van legitieme RMM- of endpoint-managementtools
level: high
```

Valideer de syntaxis van het YAML-bestand en converteer de regel naar een SIEM-query met een bijbehorende veldmapping (pipeline).

```bash safe
# Syntaxis en best practices van de Sigma-regel controleren
sigma check detect-encoded-powershell.yml

# Converteren naar Microsoft Sentinel / Defender KQL-query
sigma convert -t kusto -p microsoft_xdr detect-encoded-powershell.yml

# Converteren naar Splunk SPL met Sysmon-veldmapping
sigma convert -t splunk -p sysmon detect-encoded-powershell.yml
```

## Voorbeeld

Hieronder zie je de gegenereerde uitvoer bij conversie naar Splunk SPL met de `sysmon`-pipeline.

```text output
(Image="*\\powershell.exe" OR Image="*\\pwsh.exe")
CommandLine="*-enc*" CommandLine="*-w hidden*"
NOT ParentImage="*\\MonitoringAgent.exe"
```

Door de regel in Git op te slaan en via CI/CD te converteren, blijft je detectiebibliotheek versiebeheerd en eenvoudig te testen bij wijzigingen.

## Veelvoorkomende fouten

- **Geen verwerkingspipeline (`-p`) opgeven**: zonder pipeline worden generieke Sigma-veldnamen zoals `Image` of `CommandLine` niet omgezet naar jouw SIEM-schema (zoals `FileName` en `ProcessCommandLine` in Defender). Oplossing: gebruik altijd de juiste pipeline (`sigma list pipelines`).
- **Te brede selectie zonder `filter`-blok**: een regel die alleen op `-enc` zoekt levert in veel omgevingen honderden valse positieven op door legitieme Intune- of SCCM-scripts. Oplossing: combineer meerdere indicatoren en sluit geverifieerde parent-processen uit.
- **Ontbrekende logbronnen op endpoints**: een `process_creation`-regel werkt niet als Windows Event ID 4688 (met command-line logging) of Sysmon Event ID 1 niet wordt verzameld. Oplossing: controleer eerst de logdekking op de clients.

## Controle achteraf

Voer de geconverteerde query uit in je SIEM over de afgelopen 7 dagen om het aantal valse positieven te meten. Test de detectie daarna gecontroleerd op een testwerkstation met een onschuldig Base64-commando (zoals `Write-Host "SigmaTest"`) en bevestig dat de melding met de juiste prioriteit binnenkomt in het SOC-dashboard.

---
id: sec-fin-yara-regels-malware-herkenning
title: Bestanden en geheugen scannen op malware-patronen met YARA-regels (basis en praktijk)
category: security
subcategory: Malware en Dreigingsanalyse
description: Leer hoe je YARA-regels opbouwt met strings, hex-patronen en condities om verdachte bestanden en actieve processen snel te scannen tijdens incident response.
kind: command
platform: Windows / Linux
difficulty: gemiddeld
tech: [Security, YARA, Malware-analyse, Incident Response]
tags: [yara, malware-analyse, threat-hunting, incident-response, ioc, hex-patronen, geheugenscan, forensics, triage, detectie]
wp: [P2-K2-W2, B1-K2-W2]
related: [windows-persistentie-controleren-taken-services-runkeys, infostealers-sessietokens-diefstal, sec-fin-sigma-regels-siem-detectie]
status: practice
errorcodes: []
source: NCSC-NL en OWASP Security Guidelines | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

SHA-256-hashes zijn nuttig om exact één bekend malwarebestand te herkennen, maar zodra een aanvaller één byte wijzigt is de hash compleet anders. Met YARA herken je malwarefamilies en verdachte tools op basis van unieke tekenreeksen, bytepatronen, bestandsheaders en bestandsgrootte. Je kunt YARA-regels inzetten om hele schijven, forensische triage-collecties én het werkgeheugen van draaiende processen te doorzoeken.

## Opbouw van een YARA-regel

Elke YARA-regel bestaat uit een unieke regelnaam en drie blokken: `meta`, `strings` en `condition`.

| Onderdeel | Doel | Voorbeeld |
| --- | --- | --- |
| `meta` | Beschrijvende metadata voor analisten (geen invloed op matching) | `author = "IR-Team"`, `severity = "high"` |
| Tekst-string (`"..."`) | Zoekt leesbare ASCII- of UTF-16-strings (`wide`, `nocase`) | `$s1 = "sekurlsa::logonpasswords" ascii wide nocase` |
| Hex-string (`{ ... }`) | Zoekt exacte machinecode of bestandsheaders met wildcards (`??`) | `$mz = { 4D 5A 90 00 ?? ?? 00 00 }` |
| `filesize` / `uint16(0)` | Beperkt de scan tot specifieke bestandsgroottes of PE-headers | `uint16(0) == 0x5A4D and filesize < 5MB` |
| `condition` | Bepaalt wanneer de regel een treffer oplevert | `$mz at 0 and 2 of ($s*)` |

## Stappenplan en commando's

Schrijf een gerichte YARA-regel (`suspicious_loader.yar`) die controleert op een Windows PE-header (`0x5A4D`, oftewel `MZ`), een maximale grootte van 10 MB en een combinatie van verdachte API-aanroepen of tekenreeksen.

```text
rule Suspicious_Process_Injection_Loader
{
    meta:
        description = "Detecteert Windows PE-bestanden met verdachte injectie-API's en loader-strings"
        author      = "CERT Team"
        date        = "2026-12-15"
        severity    = "high"

    strings:
        $api1 = "VirtualAllocEx" ascii
        $api2 = "WriteProcessMemory" ascii
        $api3 = "CreateRemoteThread" ascii
        $str1 = "amsi.dll" ascii wide nocase
        $str2 = "AmsiScanBuffer" ascii wide nocase
        $hex1 = { 48 83 EC 28 48 8B 05 ?? ?? ?? ?? 48 85 C0 }

    condition:
        uint16(0) == 0x5A4D and
        filesize < 10MB and
        all of ($api*) and
        (1 of ($str*) or $hex1)
}
```

Scan een verdachte map recursief met YARA en toon direct welke strings zijn geraakt (`-s`), terwijl waarschuwingen over trage strings worden onderdrukt of zichtbaar gemaakt.

```bash safe
# Recursieve scan van een map met weergave van geraakte strings
yara -r -s suspicious_loader.yar /mnt/triage/Users/Public/

# Op Windows met meerdere threads een verdachte map scannen
yara64.exe -r -s -p 4 suspicious_loader.yar C:\Users\Public\
```

Tijdens live incident response kun je ook het geheugen van een verdacht proces (op basis van PID) scannen om fileless payloads of uitgepakte malware in RAM te vinden.

```powershell safe
# PID opzoeken van een verdacht proces en geheugen scannen met YARA
$pidTarget = (Get-Process -Name "svchost" | Select-Object -First 1).Id
.\yara64.exe -s suspicious_loader.yar $pidTarget
```

## Voorbeeld

Hieronder zie je een typische uitvoer van een YARA-scan waarbij een bestand overeenkomt met de regel en de exacte byte-offsets worden getoond.

```text output
Suspicious_Process_Injection_Loader C:\Users\Public\update_helper.exe
0x14a20:$api1: VirtualAllocEx
0x14a34:$api2: WriteProcessMemory
0x14a4c:$api3: CreateRemoteThread
0x19f08:$str1: amsi.dll
0x19f1c:$str2: AmsiScanBuffer
```

De offsets helpen een analist direct naar de relevante sectie te springen in een disassembler of hex-editor.

## Veelvoorkomende fouten

- **Te korte of generieke strings gebruiken**: strings van 3 of 4 tekens zoals `"cmd"` of `"http"` veroorzaken trage scans en grote aantallen valse positieven. Oplossing: kies unieke strings van minimaal 8 tekens en combineer ze met `and` of `2 of ($s*)`.
- **Geen bestandsgrootte- of headerfilter opnemen**: zonder `filesize` en `uint16(0) == 0x5A4D` scant YARA ook gigabytes aan ISO-, video- of databasebestanden. Oplossing: filter altijd op bestandstype en redelijke maximale grootte.
- **Vergeten van `wide` bij Windows-binaries**: veel Windows-executables en .NET-assemblies slaan strings op in UTF-16LE. Oplossing: voeg `ascii wide` toe aan tekststrings.
- **Ongeteste regels direct in EDR/AV-productie zetten**: een foutieve regel kan legitieme bedrijfssoftware in quarantaine plaatsen. Oplossing: test elke nieuwe regel eerst tegen een schone baseline-map (zoals `C:\Windows\System32`).

## Controle achteraf

Test de regel altijd op zowel een bekend testbestand (true positive) als op een map met schone Windows-systeembestanden (false positive check). Controleer met `yara -w` dat de compiler geen prestatiewaarschuwingen geeft over trage loops of korte hex-patronen.

---
id: sec-fin-sbom-vex-kwetsbaarheden-beoordelen
title: VEX (Vulnerability Exploitability eXchange) naast SBOM gebruiken om valse positieven te filteren
category: security
subcategory: Software Supply Chain
description: Combineer een Software Bill of Materials (SBOM) met VEX-documenten om kwetsbaarheidsmeldingen te prioriteren en niet-exploiteerbare CVE's aantoonbaar te filteren.
kind: procedure
platform: Linux / Windows / CI-CD
difficulty: gemiddeld
tech: [Security, SBOM, VEX, CycloneDX, DevSecOps]
tags: [sbom, vex, openvex, cyclonedx, trivy, cve, supply-chain, devsecops, kwetsbaarheidsbeheer, false-positives]
wp: [P2-K2-W1, P2-K2-W2]
related: [sec-fin-supply-chain-typosquatting-packages, incident-ernstniveaus-prioriteitsmatrix, sec-fin-cyber-insurance-technische-eisen]
status: practice
errorcodes: []
source: NCSC-NL en OWASP Security Guidelines | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Software Bill of Materials (SBOM) geeft een volledig overzicht van alle bibliotheken en afhankelijkheden in een applicatie of container-image. Wanneer je een SBOM scant tegen CVE-databases, levert dat vaak tientallen meldingen op waarvan de kwetsbare functie in de praktijk helemaal niet wordt aangeroepen. Met VEX (Vulnerability Exploitability eXchange) leg je machineleesbaar vast welke CVE's daadwerkelijk exploiteerbaar zijn en welke aantoonbaar `not_affected` zijn, zodat teams hun patchtijd richten op echte risico's.

## VEX-statussen en onderbouwingen

De OpenVEX- en CycloneDX VEX-standaarden gebruiken vier vaste statussen. Bij `not_affected` is een formele onderbouwing (*justification*) verplicht voor auditbaarheid.

| VEX-status | Betekenis | Verplichte vervolgactie |
| --- | --- | --- |
| `affected` | De kwetsbare code is aanwezig en bereikbaar in dit product | Patchen, updaten of mitigerende maatregel toepassen |
| `not_affected` | Het product is niet vatbaar voor deze CVE | Onderbouwing (`justification`) vastleggen in VEX-document |
| `fixed` | De kwetsbaarheid is verholpen in deze versie | Geen directe actie; vastleggen als bewijs voor auditors |
| `under_investigation` | Analyse loopt nog | Herbeoordelen binnen de geldende SLA |

Geldige onderbouwingen bij `not_affected` zijn onder andere `component_not_present`, `vulnerable_code_not_present`, `vulnerable_code_not_in_execute_path`, `vulnerable_code_cannot_be_controlled_by_adversary` en `inline_mitigations_already_exist`.

## Stappenplan en commando's

Genereer eerst een CycloneDX-SBOM van een container-image of projectmap met Trivy en voer een eerste kwetsbaarheidsscan uit.

```bash safe
# SBOM genereren in CycloneDX JSON-formaat
trivy image --format cyclonedx --output app-sbom.cdx.json myapp:1.4.0

# Kwetsbaarheden scannen op basis van de gegenereerde SBOM
trivy sbom app-sbom.cdx.json
```

Na technische triage door het ontwikkelteam leg je een beoordeelde CVE vast in een OpenVEX-bestand (`app.openvex.json`).

```json
{
  "@context": "https://openvex.dev/ns/v0.2.0",
  "@id": "https://bedrijf.nl/vex/myapp-1.4.0-2026-12",
  "author": "AppSec Team",
  "timestamp": "2026-12-15T10:00:00Z",
  "version": 1,
  "statements": [
    {
      "vulnerability": {
        "name": "CVE-2024-21626"
      },
      "products": [
        {
          "@id": "pkg:oci/myapp@1.4.0"
        }
      ],
      "status": "not_affected",
      "justification": "vulnerable_code_not_in_execute_path",
      "impact_statement": "De kwetsbare XML-parserfunctie wordt niet geladen of aangeroepen door de applicatieconfiguratie."
    }
  ]
}
```

Pas vervolgens het VEX-document toe tijdens de geautomatiseerde scan in je CI/CD-pipeline, zodat beoordeelde `not_affected`-bevindingen netjes worden gefilterd zonder de audittrail te verliezen.

```bash safe
# SBOM opnieuw scannen met toepassing van het VEX-document
trivy sbom --vex app.openvex.json --show-suppressed app-sbom.cdx.json
```

## Voorbeeld

Hieronder zie je de verkorte uitvoer van Trivy wanneer het VEX-document een beoordeelde CVE onderdrukt en apart rapporteert onder *Suppressed Vulnerabilities*.

```text output
app-sbom.cdx.json (cyclonedx)
=============================
Total: 2 (HIGH: 1, CRITICAL: 1)

Suppressed Vulnerabilities (VEX)
================================
+----------------+--------------------+--------------+-------------------------------------+
| VULNERABILITY  | PACKAGE            | STATUS       | JUSTIFICATION                       |
+----------------+--------------------+--------------+-------------------------------------+
| CVE-2024-21626 | libxml-helper 2.9  | not_affected | vulnerable_code_not_in_execute_path |
+----------------+--------------------+--------------+-------------------------------------+
```

## Veelvoorkomende fouten

- **VEX gebruiken om echt patchen uit te stellen**: `not_affected` mag alleen worden gebruikt na aantoonbare code- of configuratieanalyse, nooit omdat updaten "even niet uitkomt". Oplossing: laat elke VEX-verklaring reviewen door zowel een ontwikkelaar als een security-specialist.
- **VEX-documenten niet bijwerken bij nieuwe releases**: als een nieuwe applicatieversie de eerder ongebruikte functie wel gaat aanroepen, klopt de oude VEX-verklaring niet meer. Oplossing: koppel VEX-statements aan specifieke productversies (`purl`) en verifieer ze bij elke release.
- **Onjuiste Package URL (`purl`) in het VEX-bestand**: als de `purl` in het VEX-document niet exact overeenkomt met de SBOM, wordt de regel niet gematcht. Oplossing: kopieer de exacte `purl` rechtstreeks uit de gegenereerde CycloneDX-SBOM.

## Controle achteraf

Controleer in de CI/CD-pipeline dat zowel de SBOM (`app-sbom.cdx.json`) als het bijbehorende VEX-bestand (`app.openvex.json`) als build-artefact worden gearchiveerd bij elke release. Verifieer met `--show-suppressed` dat alleen expliciet onderbouwde CVE's worden onderdrukt en dat alle overige `HIGH`- en `CRITICAL`-meldingen nog steeds de build laten falen of een ticket aanmaken.

---
id: sec-fin-dns-tunneling-detectie-beperken
title: DNS-tunneling en C2-exfiltratie over DNS herkennen in logs en beperken met Protective DNS
category: security
subcategory: Netwerkbeveiliging
description: Spoor DNS-tunneling en gegevenslekken via DNS-queries op door querylengtes, subdomein-entropie en recordtypes te analyseren en blokkeer misbruik met Protective DNS.
kind: troubleshooting
platform: Windows / Linux / DNS
difficulty: gevorderd
tech: [Security, DNS, Netwerkbeveiliging, PowerShell, SIEM]
tags: [dns-tunneling, protective-dns, rpz, exfiltratie, c2, dns-logging, netwerkbeveiliging, threat-hunting, entropie, firewall]
wp: [P2-K2-W2, B1-K2-W2]
related: [sec-fin-sigma-regels-siem-detectie, incident-intake-registratie-formulier, incident-ernstniveaus-prioriteitsmatrix]
status: practice
errorcodes: []
source: NCSC-NL en OWASP Security Guidelines | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

DNS-verkeer wordt in bijna elk netwerk toegestaan, zelfs op streng gesegmenteerde werkplekken of servers zonder directe internettoegang. Aanvallers misbruiken dit door Command-and-Control (C2)-verkeer of gestolen data gecodeerd (bijvoorbeeld in hex of Base32) in subdomeinnamen te verpakken, zoals `4a6f686e2d446f65.update.aanvaller.example`. Door DNS-logs gericht te analyseren op afwijkende patronen en Protective DNS af te dwingen, herken en stop je DNS-tunneling vroegtijdig.

## Kenmerken van DNS-tunneling

Legitieme DNS-aanvragen zijn doorgaans kort, herhalend en gecached. DNS-tunneling vertoont een heel ander profiel in de logbestanden.

| Indicator | Normaal DNS-verkeer | Verdacht bij DNS-tunneling |
| --- | --- | --- |
| Lengte van subdomeinlabel | Meestal onder 25 tekens | Vaak 40 tot 63 tekens per label, totale FQDN > 100 tekens |
| Unieke subdomeinen per hoofddomein | Beperkt aantal vaste hosts (`www`, `mail`, `api`) | Honderden tot duizenden unieke subdomeinen per uur |
| Recordtypes | Voornamelijk `A`, `AAAA`, `SRV`, `PTR` | Hoog aandeel `TXT`, `NULL`, `CNAME` of `MX` naar onbekende domeinen |
| Entropie / tekenverdeling | Leesbare woorden | Willekeurig ogende hex- of Base32-reeksen met hoge entropie |
| TTL en cachegedrag | Herhaalde queries uit cache | Elke query is uniek en forceert directe recursieve opvraging |

## Stappenplan en commando's

Controleer op een Windows-werkstation of DNS-server eerst de lokale DNS-cache en clientlogs op extreem lange domeinnamen.

```powershell safe
# Lokale Windows DNS-clientcache controleren op opvallend lange domeinnamen
Get-DnsClientCache |
    Where-Object { $_.Entry.Length -gt 65 } |
    Select-Object Entry, RecordType, Data, TimeToLive |
    Sort-Object { $_.Entry.Length } -Descending |
    Format-Table -AutoSize
```

Analyseer op een Windows DNS-server de geëxporteerde DNS-log (of analytische log via `Get-WinEvent`) om domeinen te vinden met opvallend veel unieke lange queries.

```powershell safe
# Windows DNS Server Analytical/Operational events samenvatten op lange querynamen
$events = Get-WinEvent -LogName "Microsoft-Windows-DNSServer/Analytical" -Oldest -MaxEvents 5000 -ErrorAction SilentlyContinue
$events | ForEach-Object {
    $qname = $_.Properties[2].Value
    if ($qname -and $qname.Length -gt 60) {
        $parts = $qname.TrimEnd('.').Split('.')
        if ($parts.Count -ge 2) {
            [PSCustomObject]@{
                BaseDomain = ($parts[-2..-1] -join '.')
                QueryName  = $qname
                Length     = $qname.Length
            }
        }
    }
} | Group-Object BaseDomain |
    Select-Object Name, Count |
    Sort-Object Count -Descending |
    Select-Object -First 10
```

Beperk DNS-tunneling structureel op netwerkniveau met drie maatregelen:

1. **Blokkeer uitgaand DNS-verkeer (UDP/TCP 53) en bekende DoH/DoT-poorten (TCP 853)** op de perimeterfirewall voor alle clients; sta alleen de interne DNS-resolvers toe om extern te resolven.
2. **Koppel de interne resolvers aan Protective DNS** (met Response Policy Zones / RPZ of een Protective DNS-dienst) die bekende C2-, DGA- en tunnelingdomeinen blokkeert.
3. **Schakel DNS-logging in naar de SIEM** inclusief bron-IP, querynaam, querytype en antwoordcode (`NXDOMAIN`, `NOERROR`).

## Voorbeeld

Hieronder zie je de uitvoer van de PowerShell-analyse wanneer één onbekend domein opvallend veel lange, unieke subdomein-queries veroorzaakt.

```text output
Name                     Count
----                     -----
cdn-metrics-sync.example   842
akamaiedge.net              14
microsoft.com                6
```

In dit voorbeeld vallen 842 unieke lange queries naar `cdn-metrics-sync.example` direct op tegenover enkele legitieme CDN-verwijzingen. De bronhost kan direct via de DNS-log op IP-adres worden geïdentificeerd en geïsoleerd.

## Veelvoorkomende fouten

- **Legitieme diensten aanzien voor tunneling**: antivirus-reputatiechecks (zoals DNS-based hash lookups), DKIM/SPF-records en CDN-domeinen gebruiken soms ook lange `TXT`- of subdomein-queries. Oplossing: bouw een allowlist op van geverifieerde eigen leveranciersdomeinen.
- **Alleen poort 53 blokkeren maar DNS-over-HTTPS (DoH) toestaan**: moderne browsers en malware kunnen DNS via HTTPS (poort 443) naar externe resolvers sturen. Oplossing: schakel browser-DoH uit via GPO/Intune en blokkeer bekende publieke DoH-endpoints op de firewall/proxy.
- **DNS-debuglogging aanzetten zonder rotatie op een drukke DNS-server**: dit kan de schijf volschrijven of de DNS-prestaties verlagen. Oplossing: gebruik de Windows DNS Analytical log (ETW) met begrensde loggrootte en stuur events direct door naar de SIEM.

## Controle achteraf

Test vanaf een regulier clientwerkstation of directe DNS-queries naar een externe resolver (zoals `Resolve-DnsName example.com -Server 1.1.1.1`) worden geblokkeerd door de firewall, terwijl queries via de interne Protective DNS-resolver wel slagen. Controleer daarnaast of een testquery naar een RPZ-testdomein een blokkade-melding oplevert in de SIEM.

---
id: sec-fin-supply-chain-typosquatting-packages
title: Typosquatting en dependency confusion bij npm, PyPI en PowerShell Gallery herkennen en voorkomen
category: security
subcategory: Software Supply Chain
description: Voorkom dat kwaadaardige pakketten via typefouten of publieke naamkaping in je ontwikkel- en beheeromgeving belanden bij npm, PyPI en PowerShell Gallery.
kind: procedure
platform: Windows / Linux / CI-CD
difficulty: gemiddeld
tech: [Security, npm, PyPI, PowerShell, Supply Chain]
tags: [supply-chain, typosquatting, dependency-confusion, npm, pypi, powershell-gallery, lockfile, pip, nuget, devsecops]
wp: [P2-K2-W1, P2-K2-W2]
related: [sec-fin-sbom-vex-kwetsbaarheden-beoordelen, command-injectie-shell-invoer-voorkomen, sec-fin-yara-regels-malware-herkenning]
status: practice
errorcodes: []
source: NCSC-NL en OWASP Security Guidelines | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ontwikkelaars en systeembeheerders installeren dagelijks pakketten uit publieke repositories zoals npm, PyPI en de PowerShell Gallery. Aanvallers misbruiken dit via **typosquatting** (een kwaadaardig pakket met bijna dezelfde naam, zoals `reqeusts` in plaats van `requests`) en **dependency confusion** (een publiek pakket met dezelfde naam als een intern bedrijfspakket, maar met een hoger versienummer). Zodra zo'n pakket wordt geïnstalleerd, kunnen installatiescripts direct malware uitvoeren of API-sleutels stelen.

## Aanvalsvectoren en tegenmaatregelen per ecosysteem

Elk pakketbeheersysteem kent specifieke instellingen om installaties deterministisch en veilig te maken.

| Ecosysteem | Veelvoorkomend risico | Belangrijkste tegenmaatregel |
| --- | --- | --- |
| npm (Node.js) | Automatische uitvoering van `postinstall`-scripts; naamkaping | Gebruik `npm ci`, `--ignore-scripts` en scoped registries (`@bedrijf:registry=...`) |
| PyPI (Python) | `--extra-index-url` kiest hogere versie van publieke PyPI boven interne feed | Gebruik alleen `--index-url` naar interne proxy en `--require-hashes` |
| PowerShell Gallery | Ongecontroleerde `Install-Module` op beheerwerkstations | Gebruik eerst `Save-Module`, controleer digitale handtekening en interne NuGet-feed |
| Alle ecosystemen | Typefouten bij handmatig installeren | Lockfiles verplicht in Git, code review op dependency-wijzigingen |

## Stappenplan en commando's

Beveilig **npm**-installaties door een `.npmrc` te configureren die interne scopes strikt aan een eigen registry koppelt en lifecycle-scripts standaard blokkeert.

```ini
# .npmrc in de projectroot
@bedrijf:registry=https://pkgs.dev.azure.com/bedrijf/_packaging/intern-npm/npm/registry/
ignore-scripts=true
```

Gebruik in CI/CD altijd `npm ci` op basis van `package-lock.json` in plaats van `npm install`.

```bash safe
# Deterministische installatie zonder onbedoelde lifecycle-scripts
npm ci --ignore-scripts
npm audit --audit-level=high
```

Beveilig **Python (pip)** door nooit `--extra-index-url` te gebruiken voor interne pakketten (omdat pip dan alsnog publieke PyPI vergelijkt op hoogste versienummer). Wijs in plaats daarvan `--index-url` naar een interne repository-proxy en dwing hash-verificatie af.

```bash safe
# Veilig installeren met verplichte SHA-256 hashcontrole uit requirements.txt
pip install --require-hashes --index-url https://artifacts.bedrijf.nl/pypi/simple -r requirements.txt
```

Beveilig **PowerShell-modules** op beheerwerkstations door pakketten eerst lokaal op te slaan en te inspecteren voordat je ze importeert of installeert.

```powershell safe
# Module eerst downloaden zonder direct te installeren of uit te voeren
Save-Module -Name "PSWindowsUpdate" -Path "C:\Temp\ModuleReview" -Repository PSGallery

# Digitale handtekening van de gedownloade scriptbestanden controleren
Get-ChildItem -Path "C:\Temp\ModuleReview" -Include *.ps1, *.psm1, *.psd1 -Recurse |
    Get-AuthenticodeSignature |
    Select-Object Path, Status, @{N="Signer";E={$_.SignerCertificate.Subject}}
```

## Voorbeeld

Hieronder zie je de uitvoer wanneer je met `Get-AuthenticodeSignature` controleert of een gedownloade PowerShell-module geldig digitaal ondertekend is.

```text output
Path                                                Status Signer
----                                                ------ ------
C:\Temp\ModuleReview\PSWindowsUpdate\PSWindowsU...  Valid  CN=Michal Gajda, O=Michal Gajda, C=PL
C:\Temp\ModuleReview\PSWindowsUpdate\PSWindowsU...  Valid  CN=Michal Gajda, O=Michal Gajda, C=PL
```

Bij een status `NotSigned` of `HashMismatch` inspecteer je de volledige broncode handmatig of weiger je de module.

## Veelvoorkomende fouten

- **`--extra-index-url` combineren met interne Python-pakketten**: pip haalt de hoogste versie op uit zowel de publieke als de interne index. Als een aanvaller versie `99.0.0` op PyPI publiceert, wint het kwaadaardige pakket. Oplossing: gebruik één centrale interne artifact-proxy via `--index-url` die interne pakketnamen afschermt.
- **Lockfiles negeren in `.gitignore`**: zonder `package-lock.json`, `poetry.lock` of `requirements.txt` met hashes kan elke build een andere sub-dependency binnenhalen. Oplossing: commit lockfiles altijd in versiebeheer.
- **Blind vertrouwen op downloadaantallen**: aanvallers kopen of simuleren soms downloads om nep-pakketten betrouwbaar te laten lijken. Oplossing: controleer ook de bronrepository, uitgever, aanmaakdatum en recente commits.

## Controle achteraf

Controleer in je CI/CD-omgeving dat `npm ci --ignore-scripts` en `pip install --require-hashes` slagen zonder directe toegang tot publieke registries buiten de interne proxy. Verifieer op Windows-beheerwerkstations met `Get-PSRepository` dat onbekende of ongeautoriseerde PowerShell-repositories zijn verwijderd en dat de standaard `PSGallery` op `InstallationPolicy : Untrusted` staat.

---
id: sec-fin-cyber-insurance-technische-eisen
title: Technische basisvereisten voor cyberverzekeringen en audits (MFA, immutable back-ups, EDR, PAM, patching)
category: security
subcategory: Governance en Compliance
description: Overzicht van de vijf technische kernvereisten die cyberverzekeraars en auditors toetsen, inclusief concrete verificatiecommando's en bewijsvoering voor Windows- en cloudomgevingen.
kind: reference
platform: Windows / Linux / Cloud
difficulty: gemiddeld
tech: [Security, Compliance, MFA, EDR, PAM]
tags: [cyberverzekering, compliance, audit, mfa, immutable-backup, edr, pam, patchmanagement, nis2, bewijsvoering]
wp: [P2-K2-W1, P2-K2-W2]
related: [sec-fin-passkey-fido2-phishing-resistant-mfa, incident-communicatieplan-sjabloon, incident-ernstniveaus-prioriteitsmatrix, incident-intake-registratie-formulier]
status: practice
errorcodes: []
source: NCSC-NL en OWASP Security Guidelines | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cyberverzekeraars en compliance-auditors (zoals bij NIS2 of ISO 27001) stellen tegenwoordig strikte technische minimumvereisten voordat een polis wordt afgegeven of uitgekeerd. Een papieren verklaring is niet langer voldoende: je moet technisch kunnen aantonen dat basismaatregelen daadwerkelijk actief zijn over alle werkplekken, servers en cloudaccounts. Dit overzicht vat de vijf belangrijkste technische pijlers samen en laat zien hoe je direct controleerbaar bewijs verzamelt.

## De vijf technische kernvereisten

Verzekeraars focussen op de maatregelen die de kans op en schade van ransomware aantoonbaar het sterkst verkleinen.

| Pijler | Minimale eis van verzekeraars | Concrete bewijsvoering |
| --- | --- | --- |
| MFA overal | Verplichte (bij voorkeur phishing-bestendige) MFA voor e-mail, VPN, RDP, back-upconsole en alle admin-accounts | Conditional Access-rapportage en MFA-registratiestatus per gebruiker |
| Immutable back-ups | 3-2-1-1-0 strategie: minimaal 1 offline of onveranderbare (*immutable*) kopie met gescheiden credentials en periodieke hersteltest | Object Lock / Immutability-beleid + gedateerde restore-testrapporten |
| EDR / XDR op endpoints | Actieve Endpoint Detection and Response op alle werkstations en servers, inclusief 24/7-alerting | Agent-dekking (>98%), Tamper Protection actief, laatste heartbeat |
| PAM & lokale rechten | Geen standaard lokale beheerrechten voor eindgebruikers; gescheiden admin-accounts en Just-in-Time (JIT) toegang | Audit van lokale `Administrators`-groep en Entra PIM-configuratie |
| Patchmanagement | Kritieke kwetsbaarheden (CVSS >= 9.0 / CISA KEV) binnen 7–14 dagen gepatcht; geen End-of-Life OS in productie | Patchcompliance-rapportage en inventarisatie van OS-versies |

## Stappenplan en commando's

Verzamel voor een interne nulmeting of auditvoorbereiding met onderstaande PowerShell-commando's direct feitelijke statusinformatie vanaf Windows-werkstations en servers.

```powershell safe
# 1. EDR / Microsoft Defender-status en Tamper Protection controleren
Get-MpComputerStatus |
    Select-Object AMServiceEnabled, AntivirusEnabled, RealTimeProtectionEnabled,
        IsTamperProtected, AntivirusSignatureLastUpdated
```

Controleer welke accounts lid zijn van de lokale beheerdersgroep (PAM-controle) en welke recente Windows-beveiligingsupdates zijn geïnstalleerd (patchcontrole).

```powershell safe
# 2. Leden van de lokale Administrators-groep inventariseren
Get-LocalGroupMember -Group "Administrators" |
    Select-Object ObjectClass, Name, PrincipalSource

# 3. Meest recente geïnstalleerde Windows-updates opvragen
Get-HotFix |
    Sort-Object InstalledOn -Descending |
    Select-Object -First 5 HotFixID, Description, InstalledOn
```

Controleer voor de identiteitspijler in Microsoft Entra ID hoeveel gebruikers met beheerrollen daadwerkelijk MFA-methoden hebben geregistreerd.

```powershell safe
# 4. Overzicht van MFA-registratiestatus via Microsoft Graph
Connect-MgGraph -Scopes "UserAuthenticationMethod.Read.All", "Reports.Read.All"

Get-MgReportAuthenticationMethodUserRegistrationDetail |
    Where-Object { $_.IsAdmin -eq $true } |
    Select-Object UserPrincipalName, IsMfaRegistered, IsMfaCapable, DefaultMfaMethod |
    Format-Table -AutoSize
```

## Voorbeeld

Hieronder zie je een voorbeeld van de verzamelde endpoint-status voor een auditdossier.

```text output
AMServiceEnabled              : True
AntivirusEnabled              : True
RealTimeProtectionEnabled     : True
IsTamperProtected             : True
AntivirusSignatureLastUpdated : 15-12-2026 07:42:11

ObjectClass Name                        PrincipalSource
----------- ----                        ---------------
User        WORKSTATION01\Administrator Local
Group       BEDRIJF\Workstation-Admins  ActiveDirectory
```

Uit deze uitvoer blijkt direct dat Tamper Protection en realtime bescherming actief zijn, en dat reguliere eindgebruikers geen lid zijn van de lokale `Administrators`-groep.

## Veelvoorkomende fouten

- **Back-upbeheer gekoppeld aan Active Directory**: als de back-upserver lid is van hetzelfde AD-domein en met dezelfde admin-accounts werkt, versleutelt ransomware eerst de back-ups. Oplossing: isoleer de back-upomgeving volledig, gebruik aparte MFA-accounts en activeer opslag-immutability.
- **Service- en noodaccounts uitsluiten van monitoring**: verzekeraars vragen expliciet naar uitzonderingen op MFA en Conditional Access. Oplossing: beperk uitzonderingen tot maximaal twee goed bewaakte break-glass-accounts met hardware FIDO2-sleutels en directe alertering bij gebruik.
- **Vragenlijst invullen op basis van aannames**: onjuiste antwoorden op een verzekeringsaanvraag kunnen leiden tot weigering van dekking na een incident. Oplossing: onderbouw elk antwoord met recente exports, screenshots en hersteltestlogs.

## Controle achteraf

Bundel elk kwartaal een compact auditpakket met de export van MFA-status, EDR-dekking, patchcompliance, lokale beheerdersrechten en het meest recente verslag van een geslaagde back-up-restoretest. Bespreek eventuele afwijkingen direct met het beheerteam en leg herstelacties met deadline vast.
