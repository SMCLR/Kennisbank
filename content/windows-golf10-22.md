---
id: win-cert-certlm-vs-certmgr-stores-uitleg
title: Verschil tussen LocalMachine (certlm.msc) en CurrentUser (certmgr.msc) certificaatwinkels
category: windows
subcategory: Beveiliging en Endpoint
description: Begrijp het verschil tussen machine- en gebruikerscertificaatwinkels in Windows en ontdek welke opslaglocatie je gebruikt voor Personal, Root en Intermediate certificaten.
kind: concept
platform: Windows 10/11
difficulty: beginner
tech: [Windows, PKI, PowerShell]
tags: [certlm, certmgr, certificaatwinkel, localmachine, currentuser, pki, root, intermediate, personal, certificaten]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-certmgr-computer-gebruiker-certificaten, windows-certificaatwinkel-gebruiker-controleren, win-cert-pfx-export-import-private-key]
status: practice
errorcodes: []
source: Microsoft Learn Windows-clientdocumentatie | https://learn.microsoft.com/en-us/windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een Windows-client worden digitale certificaten opgeslagen in gestructureerde certificaatwinkels (certificate stores). Beheerders en gebruikers lopen regelmatig tegen vertrouwensfouten aan omdat een certificaat in de verkeerde context is geïmporteerd, bijvoorbeeld in de gebruikerswinkel terwijl een systeemservice een machinecertificaat verwacht. Dit artikel legt het verschil uit tussen `LocalMachine` (`certlm.msc`) en `CurrentUser` (`certmgr.msc`) en laat zien hoe je beide locaties met PowerShell inspecteert.

## Belangrijkste onderdelen en parameters

Windows splitst certificaten op in twee hoofdniveaus: de lokale computer (`LocalMachine`) en de aangemelde gebruiker (`CurrentUser`). De gebruikerscontext erft automatisch vertrouwde root- en tussencertificaten van de lokale computer, maar persoonlijke certificaten met privésleutel zijn strikt gescheiden.

| Certificaatwinkel | PowerShell-pad | Beheerconsole | Typisch gebruik |
| --- | --- | --- | --- |
| Personal (Machine) | `Cert:\LocalMachine\My` | `certlm.msc` | VPN-machinecertificaat, 802.1X Wi-Fi/LAN, IIS/WinRM HTTPS |
| Personal (Gebruiker) | `Cert:\CurrentUser\My` | `certmgr.msc` | E-mailversleuteling (S/MIME), code signing, gebruiker-VPN |
| Trusted Root CAs | `Cert:\LocalMachine\Root` | `certlm.msc` | Bedrijfs-Root CA voor alle gebruikers en services op het werkstation |
| Intermediate CAs | `Cert:\LocalMachine\CA` | `certlm.msc` | Tussencertificaten (Issuing CA) om de vertrouwensketen sluitend te maken |
| Trusted Publishers | `Cert:\LocalMachine\TrustedPublisher` | `certlm.msc` | Certificaten voor vertrouwde PowerShell-scripts en drivers |
| Untrusted Certificates | `Cert:\LocalMachine\Disallowed` | `certlm.msc` | Expliciet geblokkeerde of ingetrokken certificaten |

Voor wijzigingen in `LocalMachine` zijn altijd lokale administratorrechten vereist. Een standaardgebruiker kan wel eigen certificaten bekijken en importeren in `CurrentUser` via `certmgr.msc`, zonder invloed op andere gebruikers op hetzelfde apparaat.

## Stappenplan en commando's

Open eerst de juiste grafische console afhankelijk van de context die je wilt beheren.

```powershell safe
# Certificaatwinkel van de huidige gebruiker openen (geen admin nodig)
certmgr.msc
```

```powershell change admin
# Certificaatwinkel van de lokale computer openen (administrator vereist)
certlm.msc
```

Met de ingebouwde PowerShell Certificate-provider (`Cert:\`) kun je beide winkels snel en scriptbaar uitlezen en verlopen certificaten opsporen.

```powershell safe
# Persoonlijke certificaten van de machine en de huidige gebruiker vergelijken
Get-ChildItem -Path Cert:\LocalMachine\My |
    Select-Object Subject, Thumbprint, HasPrivateKey, NotAfter |
    Sort-Object NotAfter

Get-ChildItem -Path Cert:\CurrentUser\My |
    Select-Object Subject, Thumbprint, HasPrivateKey, NotAfter |
    Sort-Object NotAfter
```

```powershell safe
# Alle certificaten op de computer vinden die binnen 30 dagen verlopen
Get-ChildItem -Path Cert:\LocalMachine\My -ExpiringInDays 30 |
    Select-Object Subject, FriendlyName, NotAfter, Thumbprint
```

## Voorbeeld

Hieronder zie je een typische uitvoer van een zakelijke Windows 11-laptop waarbij een apparaatcertificaat in `LocalMachine\My` staat voor Wi-Fi (802.1X) en een S/MIME-certificaat in `CurrentUser\My`.

```text output
Subject                              Thumbprint                               HasPrivateKey NotAfter
-------                              ----------                               ------------- --------
CN=LAPTOP-FIN04.corp.contoso.local   9F4A2C81E0B7D3125A6F8C901B2E4D7A3C1E5F09          True 14-11-2027 09:15:22

Subject                              Thumbprint                               HasPrivateKey NotAfter
-------                              ----------                               ------------- --------
CN=Jan Bakker, E=j.bakker@contoso.nl 3D7E1A44B89C205F112A6B8E9C4D0F123A4B5C6D          True 22-08-2027 14:40:10
```

## Veelvoorkomende fouten

- **Root CA in CurrentUser geïmporteerd in plaats van LocalMachine**: systeemservices zoals Windows Update, Intune Management Extension of WinRM lezen alleen `LocalMachine\Root` en vertrouwen het certificaat niet. Importeer bedrijfs-CA's altijd op machineniveau.
- **Tussencertificaat in Root geplaatst**: een Issuing CA hoort in `Intermediate Certification Authorities` (`CA`), niet in `Root`. Verkeerde plaatsing kan ketenvalidatie bij TLS-clients verstoren.
- **Geen privésleutel aanwezig (`HasPrivateKey: False`)**: wanneer een `.cer`-bestand in `Personal` wordt geïmporteerd, ontbreekt de privésleutel en mislukt clientauthenticatie. Gebruik voor persoonlijke certificaten altijd een `.pfx`-bestand of auto-enrollment.
- **`certlm.msc` starten zonder verhoogde rechten**: de console opent wel in alleen-lezen modus of weigert importacties met "Access Denied". Start PowerShell of MMC altijd als administrator.

## Controle achteraf

Bevestig met PowerShell dat het verwachte certificaat in de juiste winkel staat, geldig is en over een privésleutel beschikt waar dat vereist is.

```powershell safe
# Controleren of de bedrijfs-Root CA aanwezig is in LocalMachine\Root
Get-ChildItem -Path Cert:\LocalMachine\Root |
    Where-Object { $_.Subject -like "*Contoso*" } |
    Format-Table Subject, NotAfter, Thumbprint -AutoSize
```

---
id: win-cert-self-signed-certificaat-powershell
title: Lokaal testcertificaat aanmaken en vertrouwen met New-SelfSignedCertificate
category: windows
subcategory: Beveiliging en Endpoint
description: Maak met New-SelfSignedCertificate een zelfondertekend TLS-certificaat aan in PowerShell en vertrouw het tijdelijk op een Windows-testwerkstation.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, PKI]
tags: [new-selfsignedcertificate, self-signed, testcertificaat, pki, tls, https, powershell, testlab, dnsname, certificaat]
wp: [B1-K1-W3, P2-K1-W2]
related: [win-cert-certlm-vs-certmgr-stores-uitleg, win-cert-pfx-export-import-private-key, certutil-certificaten-beheer-windows]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/module/pki/new-selfsignedcertificate | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens het testen van lokale webapplicaties, WinRM over HTTPS of PowerShell-scripts in een labomgeving is er vaak geen interne Certification Authority (AD CS) beschikbaar. Met de ingebouwde PowerShell-cmdlet `New-SelfSignedCertificate` genereer je binnen enkele seconden een modern RSA- of ECDSA-certificaat met Subject Alternative Names (SAN). Door het publieke certificaat vervolgens te importeren in `Trusted Root Certification Authorities` voorkom je browserwaarschuwingen in het testlab.

## Belangrijkste onderdelen en parameters

Moderne browsers en Windows-clients vereisen dat de hostnaam in de extensie Subject Alternative Name (`-DnsName`) staat en dat de geldigheidsduur en sleutellengte aan actuele eisen voldoen.

| Parameter | Voorbeeldwaarde | Functie |
| --- | --- | --- |
| `-DnsName` | `"app.lab.local","localhost"` | Stelt Subject en Subject Alternative Names (SAN) in |
| `-CertStoreLocation` | `"Cert:\LocalMachine\My"` | Bepaalt in welke certificaatwinkel het certificaat wordt aangemaakt |
| `-FriendlyName` | `"Lab HTTPS Test"` | Leesbare naam in `certlm.msc` voor eenvoudig beheer |
| `-KeyAlgorithm` | `RSA` | Cryptografisch algoritme (`RSA` of `ECDSA_nistP256`) |
| `-KeyLength` | `2048` of `4096` | Sleutellengte in bits voor RSA-certificaten |
| `-HashAlgorithm` | `SHA256` | Handtekeningalgoritme (gebruik nooit SHA1) |
| `-NotAfter` | `(Get-Date).AddYears(1)` | Vervaldatum van het certificaat |
| `-KeyExportPolicy` | `Exportable` | Maakt latere export als `.pfx` mogelijk (standaard `NonExportable` bij sommige profielen) |

## Stappenplan en commando's

Start PowerShell als administrator en maak eerst het zelfondertekende certificaat aan in `Cert:\LocalMachine\My`.

```powershell change admin
# Stap 1: Zelfondertekend TLS-certificaat aanmaken voor lokaal testlab
$cert = New-SelfSignedCertificate `
    -DnsName "app.lab.local", "localhost" `
    -CertStoreLocation "Cert:\LocalMachine\My" `
    -FriendlyName "Lab HTTPS Testcertificaat" `
    -KeyAlgorithm RSA `
    -KeyLength 2048 `
    -HashAlgorithm SHA256 `
    -KeyExportPolicy Exportable `
    -NotAfter (Get-Date).AddYears(1)

$cert | Select-Object Subject, Thumbprint, NotAfter
```

Exporteer vervolgens alleen het publieke deel (`.cer`) en importeer dit in de winkel voor vertrouwde basiscertificeringsinstanties (`Cert:\LocalMachine\Root`), zodat browsers en PowerShell op deze machine het certificaat vertrouwen.

```powershell change admin
# Stap 2: Publiek certificaat exporteren en vertrouwen op de lokale computer
$exportPad = "C:\Temp\lab-https-test.cer"
New-Item -Path "C:\Temp" -ItemType Directory -Force | Out-Null

Export-Certificate -Cert $cert -FilePath $exportPad | Out-Null
Import-Certificate -FilePath $exportPad -CertStoreLocation "Cert:\LocalMachine\Root"
```

Ruim het testcertificaat altijd weer op zodra je klaar bent met testen, zeker uit de Root-winkel.

```powershell change admin
# Optioneel: Testcertificaat na afloop verwijderen uit My en Root
$thumbprint = $cert.Thumbprint
Remove-Item -Path "Cert:\LocalMachine\My\$thumbprint" -ErrorAction SilentlyContinue
Remove-Item -Path "Cert:\LocalMachine\Root\$thumbprint" -ErrorAction SilentlyContinue
```

## Voorbeeld

Onderstaande uitvoer laat zien hoe `New-SelfSignedCertificate` en `Import-Certificate` het nieuwe testcertificaat bevestigen.

```text output
Subject          Thumbprint                               NotAfter
-------          ----------                               --------
CN=app.lab.local 7B3E91D4C8A2F05E14B6D7C2A9E8F1034B5C6D7E 15-12-2027 09:20:14

   PSParentPath: Microsoft.PowerShell.Security\Certificate::LocalMachine\Root

Thumbprint                                Subject
----------                                -------
7B3E91D4C8A2F05E14B6D7C2A9E8F1034B5C6D7E  CN=app.lab.local
```

## Veelvoorkomende fouten

- **Browser geeft `ERR_CERT_COMMON_NAME_INVALID`**: de gebruikte URL of hostnaam ontbreekt in `-DnsName`. Voeg alle gebruikte namen (zoals zowel `localhost` als `app.lab.local`) toe aan `-DnsName`.
- **Certificaat in `CurrentUser\My` aangemaakt zonder adminrechten, maar IIS/WinRM kan het niet vinden**: systeemservices lezen uit `LocalMachine\My`. Start PowerShell als administrator en kies `Cert:\LocalMachine\My`.
- **Zelfondertekend certificaat per ongeluk in productie uitrollen**: zelfondertekende certificaten hebben geen intrekkingsmechanisme (CRL/OCSP) en zijn uitsluitend bedoeld voor geïsoleerde testlabs.
- **Testcertificaat in `LocalMachine\Root` laten staan**: oude testcertificaten in de Root-store vormen een onnodig beveiligingsrisico. Verwijder ze direct na afronding van de test.

## Controle achteraf

Controleer met `Test-Certificate` of Windows de vertrouwensketen van het aangemaakte testcertificaat nu volledig goedkeurt.

```powershell safe
# Certificaatketen op de lokale machine verifiëren
$check = Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object { $_.FriendlyName -eq "Lab HTTPS Testcertificaat" }

Test-Certificate -Cert $check -Policy SSL
```

---
id: win-cert-crl-ocsp-keten-certutil-verify
title: Certificaatketen en intrekkingsstatus verifiëren met certutil -verify -urlfetch
category: windows
subcategory: Diagnostiek en Herstel
description: Analyseer op een Windows-client waarom een TLS- of apparaatcertificaat niet wordt vertrouwd door de volledige keten, AIA, CRL en OCSP te testen met certutil.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PKI, Certutil]
tags: [certutil, verify, urlfetch, crl, ocsp, certificaatketen, revocation, aia, cdp, pki]
wp: [B1-K2-W2, P2-K2-W1]
related: [certutil-certificaten-beheer-windows, certutil-hash-encode-certificaten-client, win-cert-certlm-vs-certmgr-stores-uitleg]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server- en clientdocumentatie | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/certutil | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-client een melding geeft zoals `CRYPT_E_REVOCATION_OFFLINE` of een onvertrouwde certificaatketen toont bij VPN, Wi-Fi (802.1X) of een interne webapplicatie, ligt de oorzaak vaak bij een onbereikbaar CRL Distribution Point (CDP), een geblokkeerde OCSP-responder of een ontbrekend tussencertificaat (AIA). Met `certutil -verify -urlfetch` test je exact dezelfde validatie-engine (CryptoAPI) die Windows zelf gebruikt.

## Belangrijkste onderdelen en parameters

`certutil` kan zowel de lokale certificaatketen als externe HTTP- en LDAP-eindpunten ophalen en controleren op geldigheid en intrekking.

| Commando / Vlag | Functie | Wanneer gebruiken |
| --- | --- | --- |
| `certutil -verify <bestand.cer>` | Controleert keten en geldigheid met lokale cache | Snelle basistest zonder nieuwe downloads |
| `certutil -verify -urlfetch <bestand.cer>` | Haalt live AIA-, CDP- (CRL) en OCSP-URL's op | Grondige diagnose van proxy-, firewall- of CRL-fouten |
| `certutil -url <bestand.cer>` | Opent de grafische URL Retrieval Tool | Interactief testen van individuele AIA-, CDP- en OCSP-links |
| `certutil -urlcache` | Toont gecachte CRL-, OCSP- en AIA-objecten | Controleren of een verouderde CRL in de clientcache zit |
| `certutil -urlcache * delete` | Leegt de volledige CryptoAPI URL-cache | Forceren dat Windows een verse CRL of OCSP-respons ophaalt |

## Stappenplan en commando's

Exporteer het verdachte certificaat eerst naar een `.cer`-bestand (of exporteer het rechtstreeks via PowerShell) en voer daarna `certutil -verify -urlfetch` uit.

```powershell safe
# Stap 1: Certificaat uit LocalMachine\My exporteren op basis van Thumbprint
$thumbprint = "9F4A2C81E0B7D3125A6F8C901B2E4D7A3C1E5F09"
Export-Certificate -Cert "Cert:\LocalMachine\My\$thumbprint" -FilePath "C:\Temp\check.cer"
```

```cmd safe
:: Stap 2: Volledige keten- en intrekkingscontrole inclusief live URL-ophaling uitvoeren
certutil -verify -urlfetch C:\Temp\check.cer
```

Als een oudere of verlopen CRL in de lokale cache blijft hangen nadat de PKI-beheerder het probleem op de server heeft opgelost, leeg je de CryptoAPI-cache op de client en test je opnieuw.

```cmd admin
:: Stap 3: Lokale CRL/OCSP/AIA-cache bekijken en leegmaken
certutil -urlcache CRL
certutil -urlcache * delete
```

Voor visuele controle per URL kun je de grafische retrieval-tool openen.

```cmd safe
:: Optioneel: Grafische URL Retrieval Tool openen voor dit certificaat
certutil -url C:\Temp\check.cer
```

## Voorbeeld

Hieronder zie je een ingekorte voorbeelduitvoer van `certutil -verify -urlfetch` waarbij de CRL- en OCSP-controles slagen.

```text output
Issuer:
    CN=Contoso Issuing CA 01
    DC=corp, DC=contoso, DC=local
Subject:
    CN=LAPTOP-FIN04.corp.contoso.local

  ----------------  Certificate AIA  ----------------
  Verified "Certificate (0)" Time: 0.047s
    [0.0] http://pki.contoso.local/CertEnroll/Contoso-Issuing-CA-01.crt

  ----------------  Certificate CDP  ----------------
  Verified "Base CRL (42)" Time: 0.031s
    [0.0] http://pki.contoso.local/CertEnroll/Contoso-Issuing-CA-01.crl

  ----------------  Certificate OCSP  ----------------
  Verified "OCSP" Time: 0.062s
    [0.0] http://ocsp.contoso.local/ocsp

Leaf certificate revocation check passed
CertUtil: -verify command completed successfully.
```

## Veelvoorkomende fouten

- **`ERROR_WINHTTP_CANNOT_CONNECT` of timeout op HTTP-CDP**: een firewall, proxy of ontbrekende DNS-resolutie blokkeert verkeer van de client naar het PKI-eindpunt (vaak poort 80). Controleer bereikbaarheid met `Test-NetConnection` en controleer WinHTTP-proxyinstellingen (`netsh winhttp show proxy`).
- **`Revocation function was unable to check revocation because the revocation server was offline`**: de gepubliceerde CRL is verlopen of de OCSP-responder reageert niet. Controleer de `NextUpdate`-datum van de CRL op de uitgevende CA.
- **`A certificate chain could not be built to a trusted root authority`**: het Root CA- of Issuing CA-certificaat ontbreekt in `LocalMachine\Root` of `LocalMachine\CA`, en de AIA-URL is niet bereikbaar om het automatisch op te halen.
- **Alleen testen als ingelogde gebruiker terwijl het probleem in SYSTEM-context zit**: een ingelogde gebruiker heeft vaak een eigen browserproxy, terwijl systeemservices WinHTTP gebruiken. Test in dat geval ook de WinHTTP-proxyconfiguratie.

## Controle achteraf

Voer na het oplossen van netwerk- of CRL-problemen opnieuw `certutil -verify -urlfetch` uit en controleer of onderaan de uitvoer zowel `Leaf certificate revocation check passed` als `CertUtil: -verify command completed successfully.` verschijnt.

```cmd safe
:: Eindcontrole op het certificaat zonder waarschuwingen
certutil -verify -urlfetch C:\Temp\check.cer | findstr /I "passed failed error offline"
```

---
id: win-cert-autoenrollment-pulse-certutil
title: Certificaat auto-enrollment handmatig forceren met certutil -pulse en gpupdate
category: windows
subcategory: Beveiliging en Endpoint
description: Forceer directe aanvraag of vernieuwing van machine- en gebruikerscertificaten via Active Directory Certificate Services (AD CS) met gpupdate en certutil -pulse.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PKI, Active Directory]
tags: [certutil, pulse, auto-enrollment, adcs, gpo, gpupdate, machinecertificaat, gebruikerscertificaat, pki, certificaat]
wp: [B1-K1-W3, P2-K1-W2]
related: [certutil-certificaten-beheer-windows, win-cert-certlm-vs-certmgr-stores-uitleg, win-cert-crl-ocsp-keten-certutil-verify]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server- en clientdocumentatie | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/certutil | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een Active Directory-omgeving ontvangen Windows-clients automatisch machine- en gebruikerscertificaten via AD CS auto-enrollment, aangestuurd door Group Policy en ingebouwde geplande taken. Standaard controleert Windows echter pas om de 8 uur of bij het aanmelden op nieuwe of te vernieuwen certificaten. Na een wijziging in een certificaatsjabloon of groepslidmaatschap wil je dit proces direct forceren zonder te wachten of te herstarten.

## Belangrijkste onderdelen en parameters

Auto-enrollment draait afzonderlijk voor de computercontext (`SystemTask`) en de gebruikerscontext (`UserTask`). Welke context je triggert bepaalt welke certificaten worden aangevraagd.

| Onderdeel | Context | Functie |
| --- | --- | --- |
| `gpupdate /force` | Machine + Gebruiker | Haalt de actuele Public Key Policies (Auto-Enrollment GPO) op |
| `certutil -pulse` | Machine (Admin vereist) | Triggert direct de machine auto-enrollment taak |
| `certutil -pulse -user` | Gebruiker | Triggert direct de gebruiker auto-enrollment taak |
| `\Microsoft\Windows\CertificateServicesClient\SystemTask` | Machine | Ingebouwde Windows Scheduled Task voor computercertificaten |
| `\Microsoft\Windows\CertificateServicesClient\UserTask` | Gebruiker | Ingebouwde Windows Scheduled Task voor gebruikerscertificaten |

## Stappenplan en commando's

Vernieuw eerst het groepsbeleid zodat eventuele nieuwe auto-enrollment-instellingen op de client actief zijn.

```cmd safe
:: Stap 1: Groepsbeleid verversen
gpupdate /force
```

Forceer daarna de certificaataanvraag voor de lokale computer (als administrator) en/of voor de ingelogde gebruiker.

```cmd admin
:: Stap 2a: Machine auto-enrollment direct starten
certutil -pulse
```

```cmd safe
:: Stap 2b: Gebruiker auto-enrollment direct starten
certutil -pulse -user
```

Controleer vervolgens de status van de onderliggende geplande taken en het Application-eventlog voor directe feedback of foutcodes.

```powershell safe
# Stap 3: Status van CertificateServicesClient taken controleren
Get-ScheduledTask -TaskPath "\Microsoft\Windows\CertificateServicesClient\" |
    Get-ScheduledTaskInfo |
    Select-Object TaskName, LastRunTime, LastTaskResult
```

```powershell safe
# Stap 4: Recente AutoEnrollment-meldingen uit het Application-logboek lezen
Get-WinEvent -FilterHashtable @{
    LogName      = 'Application'
    ProviderName = 'Microsoft-Windows-CertificateServicesClient-AutoEnrollment'
} -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

## Voorbeeld

Wanneer `certutil -pulse` slaagt, reageert het commando kort en verschijnt kort daarna het nieuwe certificaat in `LocalMachine\My` samen met een succesmelding in het eventlog.

```text output
CertUtil: -pulse command completed successfully.

TaskName          LastRunTime         LastTaskResult
--------          -----------         --------------
SystemTask        15-12-2026 09:34:12              0
UserTask          15-12-2026 09:34:18              0
```

## Veelvoorkomende fouten

- **Nieuw groepslidmaatschap is nog niet actief in het Kerberos-ticket**: als een computeraccount of gebruiker net is toegevoegd aan een AD-groep met `Autoenroll`-rechten op het sjabloon, moet het Kerberos-ticket eerst worden vernieuwd (via `klist -li 0x3e7 purge` of opnieuw aanmelden).
- **Auto-Enrollment GPO staat niet aan**: als in Group Policy onder `Public Key Policies -> Certificate Services Client - Auto-Enrollment` de status niet op `Enabled` staat, doet `certutil -pulse` niets. Controleer dit met `gpresult /r`.
- **Onvoldoende rechten op het certificaatsjabloon**: het computer- of gebruikersaccount heeft op het AD CS-sjabloon zowel `Read`, `Enroll` als `Autoenroll` nodig. Zonder `Autoenroll` werkt alleen handmatige aanvraag.
- **Geen directe verbinding met de CA (DCOM/RPC geblokkeerd)**: thuiswerkers zonder VPN of met geblokkeerde RPC-poorten kunnen geen AD CS-certificaat aanvragen. Event ID 64 of 15 in het Application-logboek wijst op `RPC server is unavailable`.

## Controle achteraf

Controleer in PowerShell of het nieuw uitgegeven certificaat met een recente uitgiftedatum aanwezig is in de juiste winkel.

```powershell safe
# Nieuwste certificaten in LocalMachine\My en CurrentUser\My tonen
Get-ChildItem -Path Cert:\LocalMachine\My |
    Sort-Object NotBefore -Descending |
    Select-Object -First 3 Subject, Issuer, NotBefore, NotAfter
```

---
id: win-cert-pfx-export-import-private-key
title: Certificaat met privésleutel exporteren en importeren (.pfx vs .cer) met PowerShell
category: windows
subcategory: Beveiliging en Endpoint
description: Exporteer en importeer certificaten inclusief privésleutel veilig in .pfx-formaat met PowerShell en voorkom dat privésleutels onnodig exporteerbaar blijven.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, PowerShell, PKI]
tags: [pfx, cer, export-pfxcertificate, import-pfxcertificate, private key, privésleutel, powershell, pki, certificaat, beveiliging]
wp: [B1-K1-W3, P2-K1-W2]
related: [win-cert-certlm-vs-certmgr-stores-uitleg, win-cert-self-signed-certificaat-powershell, windows-certmgr-computer-gebruiker-certificaten]
status: practice
errorcodes: []
source: Microsoft Learn PowerShell-documentatie | https://learn.microsoft.com/en-us/powershell/module/pki/import-pfxcertificate | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het verhuizen van een clientcertificaat, een code-signingcertificaat of een lokaal TLS-certificaat moet de bijbehorende privésleutel vaak mee worden overgezet. Een standaard `.cer`-bestand bevat uitsluitend de publieke sleutel en het certificaat zelf. Voor het veilig verplaatsen van een certificaat inclusief privésleutel gebruik je een met een wachtwoord (of AD-account) beveiligd `.pfx`-bestand (PKCS#12) via `Export-PfxCertificate` en `Import-PfxCertificate`.

## Belangrijkste onderdelen en parameters

Het verschil tussen `.cer` en `.pfx` bepaalt welke cmdlet je gebruikt en welke beveiligingsmaatregelen nodig zijn.

| Bestandsformaat | Bevat privésleutel | Beveiliging | PowerShell-cmdlets |
| --- | --- | --- | --- |
| `.cer` / `.crt` | Nee (alleen publiek deel) | Geen wachtwoord nodig | `Export-Certificate`, `Import-Certificate` |
| `.pfx` / `.p12` | Ja (certificaat + privésleutel + optioneel keten) | Verplicht wachtwoord of `-ProtectTo` | `Export-PfxCertificate`, `Import-PfxCertificate` |

Belangrijke parameters bij het werken met `.pfx`-bestanden:

| Parameter | Cmdlet | Functie |
| --- | --- | --- |
| `-Password` | Beide | `SecureString` wachtwoord voor versleuteling van het `.pfx`-bestand |
| `-ChainOption BuildChain` | `Export-PfxCertificate` | Neemt tussencertificaten automatisch mee in de export |
| `-ProtectTo` | `Export-PfxCertificate` | Versleutelt de PFX voor een specifieke AD-gebruiker of -groep zonder los wachtwoord |
| `-Exportable` | `Import-PfxCertificate` | Staat toe dat de privésleutel later opnieuw geëxporteerd wordt (laat weg voor hogere veiligheid) |

## Stappenplan en commando's

Vraag het exportwachtwoord altijd interactief op met `Read-Host -AsSecureString`, zodat het wachtwoord niet in platte tekst in je script of PowerShell-geschiedenis belandt.

```powershell change admin
# Stap 1: Certificaat inclusief privésleutel en keten exporteren naar .pfx
$thumbprint = "7B3E91D4C8A2F05E14B6D7C2A9E8F1034B5C6D7E"
$pfxPad = "C:\Temp\app-export.pfx"
$wachtwoord = Read-Host -Prompt "Voer een sterk PFX-wachtwoord in" -AsSecureString

Export-PfxCertificate `
    -Cert "Cert:\LocalMachine\My\$thumbprint" `
    -FilePath $pfxPad `
    -Password $wachtwoord `
    -ChainOption BuildChain
```

Importeer het `.pfx`-bestand op het doelwerkstation. Laat `-Exportable` bewust weg op productiewerkstations zodat niemand de privésleutel later nog kan stelen uit de certificaatwinkel.

```powershell change admin
# Stap 2: .pfx-bestand importeren in LocalMachine\My (privésleutel niet opnieuw exporteerbaar)
$pfxPad = "C:\Temp\app-export.pfx"
$wachtwoord = Read-Host -Prompt "Voer het PFX-wachtwoord in" -AsSecureString

Import-PfxCertificate `
    -FilePath $pfxPad `
    -CertStoreLocation "Cert:\LocalMachine\My" `
    -Password $wachtwoord
```

Verwijder het tijdelijke `.pfx`-bestand van schijf zodra de import geslaagd is.

```powershell change admin
# Stap 3: Tijdelijk .pfx-bestand direct opruimen
Remove-Item -Path "C:\Temp\app-export.pfx" -Force
```

## Voorbeeld

Hieronder zie je de uitvoer van een geslaagde PFX-import op een Windows 11-client.

```text output
   PSParentPath: Microsoft.PowerShell.Security\Certificate::LocalMachine\My

Thumbprint                                Subject
----------                                -------
7B3E91D4C8A2F05E14B6D7C2A9E8F1034B5C6D7E  CN=app.lab.local
```

## Veelvoorkomende fouten

- **`Cannot export non-exportable private key`**: het oorspronkelijke certificaat is ooit zonder de vlag `-Exportable` (of via een AD CS-sjabloon zonder exportrechten) geïmporteerd. Je kunt de privésleutel dan niet exporteren en moet een nieuw certificaat aanvragen.
- **Wachtwoord hardcoded in een `.ps1`-script zetten**: dit vormt een direct beveiligingsrisico in versiebeheer en logbestanden. Gebruik altijd `Read-Host -AsSecureString` of `-ProtectTo` binnen Active Directory.
- **`.pfx`-bestand laten rondslingeren in `C:\Temp` of `Downloads`**: iedereen met leesrechten op dat bestand kan offline het wachtwoord proberen te kraken. Verwijder het bestand direct na de import.
- **Service kan privésleutel niet lezen na import**: wanneer een specifieke Windows-service (zoals een applicatiepool of agent) het certificaat gebruikt, moet het serviceaccount leesrechten krijgen op de privésleutel via `certlm.msc` (`All Tasks -> Manage Private Keys`).

## Controle achteraf

Controleer of het geïmporteerde certificaat in de juiste winkel staat en of `HasPrivateKey` op `True` staat.

```powershell safe
# Verifiëren dat het certificaat met privésleutel aanwezig is
Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object { $_.Thumbprint -eq "7B3E91D4C8A2F05E14B6D7C2A9E8F1034B5C6D7E" } |
    Select-Object Subject, HasPrivateKey, NotAfter
```

---
id: win-id-kerberos-klist-tickets-purge-client
title: Kerberos-tickets (TGT en TGS) inspecteren en vernieuwen met klist
category: windows
subcategory: Diagnostiek en Herstel
description: Bekijk actieve Kerberos TGT- en TGS-tickets op een domein-Windows-client en vernieuw verouderde groepsrechten zonder herstart met klist purge.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Active Directory, Kerberos]
tags: [klist, kerberos, tgt, tgs, purge, active directory, authenticatie, groepslidmaatschap, tickets, client]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-client-smb-cache-klist-kerberos-vernieuwen, win-id-nltest-domeincontroller-site-check, windows-dsregcmd-apparaatstatus]
status: practice
errorcodes: []
source: Microsoft Learn Windows-commando's | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/klist | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een Active Directory-domein gebruikt Windows het Kerberos-protocol voor Single Sign-On (SSO) naar bestandsservers, intranetten en SQL- of RDP-diensten. Wanneer een gebruiker of computer nieuw is toegevoegd aan een AD-beveiligingsgroep, blijven oude rechten vaak actief totdat het Kerberos-ticket verloopt (standaard na 10 uur). Met `klist` controleer je welke tickets in het geheugen staan en met `klist purge` dwing je de client om direct verse tickets bij de domeincontroller op te halen.

## Belangrijkste onderdelen en parameters

Kerberos werkt met twee soorten tickets op de client: een **TGT** (Ticket Granting Ticket, herkenbaar aan `krbtgt/<DOMEIN>`) voor algemene aanmelding, en **TGS**-tickets (Service Tickets, zoals `cifs/filesrv01` of `http/intranet`) voor specifieke diensten.

| Commando | Context | Functie |
| --- | --- | --- |
| `klist` | Huidige gebruiker | Toont alle gecachte TGT- en TGS-tickets van de ingelogde gebruiker |
| `klist tgt` | Huidige gebruiker | Toont gedetailleerde eigenschappen van het actieve TGT en de KDC |
| `klist purge` | Huidige gebruiker | Verwijdert alle Kerberos-tickets van de huidige aanmeldsessie |
| `klist -li 0x3e7` | Computer (`SYSTEM`, admin) | Toont de Kerberos-tickets van het lokale computeraccount |
| `klist -li 0x3e7 purge` | Computer (`SYSTEM`, admin) | Verwijdert de Kerberos-tickets van het computeraccount (handig voor GPO/AD CS) |

## Stappenplan en commando's

Inspecteer eerst de huidige Kerberos-tickets om te zien of Kerberos überhaupt wordt gebruikt (in plaats van fallback naar NTLM) en welke domeincontroller het TGT heeft uitgegeven.

```cmd safe
:: Stap 1: Alle actieve Kerberos-tickets van de huidige gebruiker bekijken
klist
```

```cmd safe
:: Stap 2: Details van het Ticket Granting Ticket (TGT) en de KDC opvragen
klist tgt
```

Als een gebruiker net toegang heeft gekregen tot een netwerkshare via een nieuwe AD-groep, verwijder je de gecachte tickets. Bij de volgende toegangspoging vraagt Windows automatisch een nieuw TGT en TGS op.

```cmd safe
:: Stap 3: Kerberos-tickets van de huidige gebruiker wissen
klist purge
```

Wanneer een **computeraccount** aan een nieuwe AD-groep is toegevoegd (bijvoorbeeld voor een GPO-filter of machinecertificaat), wis je de tickets van de LocalSystem-sessie (`0x3e7`) vanuit een administrator-prompt.

```cmd admin
:: Stap 4: Kerberos-tickets van het computeraccount bekijken en wissen
klist -li 0x3e7
klist -li 0x3e7 purge
```

## Voorbeeld

Hieronder zie je een voorbeeld van `klist` op een Windows 11-werkstation met een actief TGT en een TGS voor een bestandsserver (`cifs/`).

```text output
Current LogonId is 0:0x1b4f2a

Cached Tickets: (2)

#0>     Client: j.bakker @ CORP.CONTOSO.LOCAL
        Server: krbtgt/CORP.CONTOSO.LOCAL @ CORP.CONTOSO.LOCAL
        KerbTicket Encryption Type: AES-256-CTS-HMAC-SHA1-96
        Ticket Flags 0x40e10000 -> forwardable renewable initial pre_authent name_canonicalize
        Start Time: 12/15/2026 8:05:11 (local)
        End Time:   12/15/2026 18:05:11 (local)
        Renew Time: 12/22/2026 8:05:11 (local)
        Session Key Type: AES-256-CTS-HMAC-SHA1-96

#1>     Client: j.bakker @ CORP.CONTOSO.LOCAL
        Server: cifs/filesrv01.corp.contoso.local @ CORP.CONTOSO.LOCAL
        KerbTicket Encryption Type: AES-256-CTS-HMAC-SHA1-96
        Ticket Flags 0x40a50000 -> forwardable renewable pre_authent ok_as_delegate name_canonicalize
        Start Time: 12/15/2026 8:12:44 (local)
        End Time:   12/15/2026 18:12:44 (local)
```

## Veelvoorkomende fouten

- **Geen `cifs/`-ticket zichtbaar na openen van een share**: de gebruiker verbindt via een IP-adres (`\\10.0.10.20\share`) in plaats van een FQDN (`\\filesrv01.corp.contoso.local\share`), waardoor Windows terugvalt op NTLM. Gebruik altijd DNS-namen voor Kerberos.
- **Lokaal toegangstoken niet vernieuwd na `klist purge`**: `klist purge` vernieuwt netwerktickets naar externe servers, maar niet het lokale Windows-toegangstoken voor lokale beheerdersgroepen. Voor lokale groepswijzigingen moet de gebruiker zich opnieuw aanmelden.
- **`klist purge` uitvoeren zonder verbinding met een domeincontroller**: wanneer een thuiswerker offline is (geen VPN), verwijdert `klist purge` de nog geldige tickets zonder dat er nieuwe kunnen worden opgehaald. Controleer eerst de bereikbaarheid van een DC.
- **Tijdsverschil tussen client en domeincontroller**: bij meer dan 5 minuten klokafwijking weigert de KDC nieuwe tickets met fout `KRB_AP_ERR_SKEW`. Controleer tijdsynchronisatie met `w32tm /query /status`.

## Controle achteraf

Open na `klist purge` opnieuw de netwerkshare of webapplicatie en controleer met `klist` of er nieuwe tickets met een actuele `Start Time` zijn uitgegeven.

```cmd safe
:: Controleren of nieuwe tickets en actuele groepslidmaatschappen actief zijn
klist
whoami /groups | findstr /I "Contoso"
```

---
id: win-id-nltest-domeincontroller-site-check
title: Domeincontroller en AD-site op een Windows-client controleren met nltest
category: windows
subcategory: Diagnostiek en Herstel
description: Stel met nltest vast welke domeincontroller en Active Directory-site een Windows-client gebruikt en verifieer de status van het secure channel.
kind: command
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Active Directory, Netwerk]
tags: [nltest, dsgetdc, dsgetsite, domeincontroller, active directory, ad-site, secure channel, sc_verify, logonserver, diagnostiek]
wp: [B1-K2-W2, P2-K2-W1]
related: [win-id-kerberos-klist-tickets-purge-client, windows-dsregcmd-apparaatstatus, win-cert-autoenrollment-pulse-certutil]
status: practice
errorcodes: []
source: Microsoft Learn Windows-commando's | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/nltest | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows-client traag aanmeldt, Group Policy-updates laat doorkomen of plotseling een domeinvertrouwensfout geeft, moet je snel kunnen vaststellen met welke domeincontroller (DC) de client communiceert en in welke Active Directory-site de client valt. Met `nltest` controleer je live de DC-locatie (DC Locator), de toegewezen AD-site en de gezondheid van het Netlogon secure channel.

## Belangrijkste onderdelen en parameters

`nltest` praat direct met de Netlogon-service op het werkstation en levert veel betrouwbaardere informatie dan alleen de omgevingsvariabele `%LOGONSERVER%`, die tijdens een sessie verouderd kan raken.

| Commando | Functie | Praktisch gebruik |
| --- | --- | --- |
| `nltest /dsgetdc:<domein>` | Toont de huidige gecachte DC, site en ondersteunde rollen | Controleren of een lokale of externe DC wordt gebruikt |
| `nltest /dsgetdc:<domein> /force` | Forceert een nieuwe DNS- en DC Locator-zoekopdracht | Testen na VPN-verbinding of netwerkwissel |
| `nltest /dsgetsite` | Toont de Active Directory-site waartoe de client behoort | Opsporen van ontbrekende subnetten in AD Sites and Services |
| `nltest /sc_query:<domein>` | Leest de laatst bekende status van het secure channel | Snelle passieve statuscontrole |
| `nltest /sc_verify:<domein>` | Verifieert actief het secure channel met de DC (admin) | Diagnose bij "The trust relationship failed"-meldingen |

## Stappenplan en commando's

Controleer eerst welke domeincontroller en AD-site de client op dit moment gebruikt.

```cmd safe
:: Stap 1: Huidige domeincontroller en site-informatie opvragen
nltest /dsgetdc:corp.contoso.local
nltest /dsgetsite
```

Als het werkstation net is verbonden met een ander netwerk of VPN, forceer je een nieuwe DC-zoekactie om te zien of Windows de dichtstbijzijnde domeincontroller kiest.

```cmd safe
:: Stap 2: Nieuwe DC-detectie forceren zonder cache
nltest /dsgetdc:corp.contoso.local /force
```

Verifieer vervolgens het beveiligde kanaal (secure channel) tussen het computeraccount en het domein vanuit een verhoogde opdrachtprompt of PowerShell-sessie.

```cmd admin
:: Stap 3: Actief het Netlogon secure channel verifiëren
nltest /sc_verify:corp.contoso.local
```

```powershell safe
# Alternatief in PowerShell om de aanmeldserver en het secure channel te tonen
Write-Output "LogonServer: $env:LOGONSERVER"
Test-ComputerSecureChannel -Verbose
```

## Voorbeeld

Onderstaande uitvoer toont een gezonde client in de site `Amsterdam-HQ` die communiceert met `DC01.corp.contoso.local`.

```text output
           DC: \\DC01.corp.contoso.local
      Address: \\10.20.1.10
     Dom Guid: 4c8e2a19-7b3d-4e92-9f11-8a2c3d4e5f60
     Dom Name: corp.contoso.local
  Forest Name: corp.contoso.local
 Dc Site Name: Amsterdam-HQ
Our Site Name: Amsterdam-HQ
        Flags: PDC GC DS LDAP KDC TIMESERV WRITABLE DNS_DC DNS_DOMAIN DNS_FOREST CLOSE_SITE FULL_SECRET WS DS_8 DS_9 DS_10
The command completed successfully
```

## Veelvoorkomende fouten

- **`Our Site Name` is leeg of wijkt af van `Dc Site Name` (en `CLOSE_SITE` ontbreekt)**: het huidige IP-subnet (bijvoorbeeld een nieuw Wi-Fi- of VPN-bereik) is niet gekoppeld aan een site in AD Sites and Services. De client kiest dan een willekeurige, mogelijk trage DC op een andere vestiging.
- **`ERROR_NO_SUCH_DOMAIN` (1355)**: de client kan de SRV-records (`_ldap._tcp.dc._msdcs.<domein>`) niet ophalen via DNS. Controleer de DNS-serverinstellingen met `ipconfig /all` en test met `nslookup`.
- **`nltest /sc_verify` meldt `ERROR_ACCESS_DENIED` of `The trust relationship failed`**: het wachtwoord van het computeraccount loopt niet meer synchroon met AD. Herstel dit in PowerShell met `Test-ComputerSecureChannel -Repair -Credential (Get-Credential)` terwijl de client een DC kan bereiken.
- **`nltest` niet gevonden op Windows Home**: `nltest.exe` is standaard aanwezig op Windows 10/11 Pro en Enterprise. Home-edities ondersteunen geen traditionele AD-domeindeelname.

## Controle achteraf

Bevestig dat zowel `Our Site Name` overeenkomt met `Dc Site Name`, de vlag `CLOSE_SITE` zichtbaar is en `Test-ComputerSecureChannel` de waarde `True` teruggeeft.

```powershell safe
# Snelle eindcontrole van AD-site en secure channel
nltest /dsgetsite
Test-ComputerSecureChannel
```

---
id: win-id-cmdkey-vault-opgeslagen-wachtwoorden
title: Opgeslagen RDP- en SMB-inloggegevens beheren en opschonen met cmdkey
category: windows
subcategory: Beveiliging en Endpoint
description: Bekijk en verwijder opgeslagen RDP-, SMB- en netwerkwachtwoorden in Windows Referentiebeheer via de opdrachtregel met cmdkey /list en cmdkey /delete.
kind: procedure
platform: Windows 10/11
difficulty: beginner
tech: [Windows, Credential Manager, CMD]
tags: [cmdkey, referentiebeheer, credential manager, rdp, smb, wachtwoorden, vault, opschonen, inloggegevens, clientbeheer]
wp: [B1-K1-W3, B1-K2-W2]
related: [windows-client-netwerkshare-smb-verificatie-cmdkey, windows-credential-manager-aanmeldgegevens, win-id-kerberos-klist-tickets-purge-client]
status: practice
errorcodes: []
source: Microsoft Learn Windows-commando's | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/cmdkey | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een gebruiker bij Extern bureaublad (RDP) of een netwerkshare het vakje "Mijn referenties onthouden" aanvinkt, slaat Windows deze gegevens op in Referentiebeheer (Credential Manager). Na een wachtwoordwijziging zorgen verouderde vermeldingen regelmatig voor directe accountvergrendelingen (account lockouts) of onverklaarbare toegangsfouten. Met `cmdkey` inventariseer en schoon je deze opgeslagen referenties snel en scriptbaar op zonder door menu's te klikken.

## Belangrijkste onderdelen en parameters

`cmdkey` werkt altijd in de context van de huidige gebruiker. Opgeslagen vermeldingen hebben een duidelijk voorvoegsel (`Target`), zoals `TERMSRV/` voor RDP-verbindingen of `Domain:target=` voor SMB-shares.

| Commando / Parameter | Functie | Voorbeeld |
| --- | --- | --- |
| `cmdkey /list` | Toont alle opgeslagen referenties van de huidige gebruiker | `cmdkey /list` |
| `cmdkey /list:<target>` | Filtert op een specifieke servernaam of doelwit | `cmdkey /list:TERMSRV/*` |
| `cmdkey /delete:<target>` | Verwijdert een opgeslagen vermelding definitief | `cmdkey /delete:TERMSRV/app01.contoso.local` |
| `cmdkey /add:<target> /user:<user>` | Slaat nieuwe Windows-referenties op (vraagt interactief om wachtwoord) | `cmdkey /add:filesrv01 /user:CONTOSO\j.bakker` |
| `cmdkey /generic:<target> /user:<user>` | Slaat algemene (Generic) inloggegevens op | `cmdkey /generic:git:https://dev.local /user:jbakker` |

## Stappenplan en commando's

Inventariseer eerst alle opgeslagen referenties in de gebruikerskluis.

```cmd safe
:: Stap 1: Alle opgeslagen inloggegevens in Windows Referentiebeheer tonen
cmdkey /list
```

Verwijder daarna de verouderde RDP- of SMB-vermelding op basis van de exacte naam achter `Target:`.

```cmd safe
:: Stap 2: Specifieke opgeslagen RDP- en SMB-vermelding verwijderen
cmdkey /delete:TERMSRV/rdp01.corp.contoso.local
cmdkey /delete:filesrv01.corp.contoso.local
```

Moet je een werkstation opschonen waarbij tientallen oude `TERMSRV/`-vermeldingen staan, dan kun je dit gecontroleerd automatiseren via PowerShell.

```powershell change
# Stap 3: Alle opgeslagen RDP-referenties (TERMSRV/*) voor de huidige gebruiker opschonen
$targets = cmdkey /list | Select-String -Pattern "Target:\s*(TERMSRV/.+)$" |
    ForEach-Object { $_.Matches.Groups[1].Value.Trim() }

foreach ($target in $targets) {
    Write-Output "Verwijderen: $target"
    cmdkey /delete:$target
}
```

Wil je juist een nieuwe referentie veilig toevoegen, laat `/pass:` dan weg zodat `cmdkey` het wachtwoord verborgen opvraagt.

```cmd safe
:: Optioneel: Nieuwe share-referentie toevoegen met verborgen wachtwoordprompt
cmdkey /add:nas01.lab.local /user:j.bakker
```

## Voorbeeld

Hieronder zie je de uitvoer van `cmdkey /list` met zowel een RDP-vermelding als een opgeslagen netwerkshare.

```text output
Currently stored credentials:

    Target: Domain:target=TERMSRV/rdp01.corp.contoso.local
    Type: Domain Password
    User: CORP\j.bakker

    Target: Domain:target=filesrv01.corp.contoso.local
    Type: Domain Password
    User: CORP\j.bakker
```

Let op: gebruik bij `cmdkey /delete:` alleen het gedeelte ná `Domain:target=` of `LegacyGeneric:target=`, dus `cmdkey /delete:TERMSRV/rdp01.corp.contoso.local`.

## Veelvoorkomende fouten

- **Het voorvoegsel `Domain:target=` meegeven aan `/delete:`**: `cmdkey` geeft dan de foutmelding `Element not found`. Gebruik alleen de doelnaam zelf, bijvoorbeeld `TERMSRV/server01`.
- **`cmdkey` uitvoeren als een ander administratoraccount**: Referentiebeheer is per gebruikersprofiel gescheiden. Als je een beheerprompt opent met een apart adminaccount, zie je de kluis van de beheerder en niet die van de eindgebruiker.
- **Wachtwoord in platte tekst achter `/pass:` typen**: dit blijft zichtbaar in PowerShell-geschiedenis (`ConsoleHost_history.txt`) en eventlogs. Laat `/pass:` altijd weg zodat je een interactieve prompt krijgt.
- **Alleen `cmdkey` opschonen terwijl een actieve SMB-sessie nog openstaat**: Windows houdt bestaande netwerkverbindingen vast totdat ze gesloten worden. Voer na het verwijderen van SMB-referenties ook `net use * /delete /y` uit.

## Controle achteraf

Controleer opnieuw met `cmdkey /list` of de verwijderde doelwitten verdwenen zijn, of open de grafische interface voor visuele verificatie.

```cmd safe
:: Verifiëren dat de oude vermeldingen zijn opgeschoond
cmdkey /list
control /name Microsoft.CredentialManager
```

---
id: win-id-smartcard-piv-middleware-windows
title: Smartcards en PIV-tokens (YubiKey) testen op Windows 11 met certutil -scinfo
category: windows
subcategory: Beveiliging en Endpoint
description: Test smartcards en PIV-hardwaretokens zoals een YubiKey op Windows 11 met certutil -scinfo en controleer de status van de Smart Card-services en minidriver.
kind: troubleshooting
platform: Windows 10/11
difficulty: gevorderd
tech: [Windows, PKI, Smartcard]
tags: [certutil, scinfo, smartcard, piv, yubikey, minidriver, scardsvr, certificaten, authenticatie, windows 11]
wp: [B1-K2-W2, P2-K2-W1]
related: [certutil-certificaten-beheer-windows, win-cert-crl-ocsp-keten-certutil-verify, win-id-passkeys-windows-11-webauthn]
status: practice
errorcodes: []
source: Microsoft Learn Windows-beveiligingsdocumentatie | https://learn.microsoft.com/en-us/windows/security/identity-protection/smart-cards/smart-card-debugging-information | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor sterke MFA, Privileged Access Workstations (PAW) en Windows-aanmelding worden steeds vaker fysieke smartcards of PIV-compatibele USB-tokens (zoals een YubiKey) ingezet. Wanneer Windows 11 het token niet herkent of het aanmeldcertificaat weigert, biedt `certutil -scinfo` een complete end-to-end diagnose van de kaartlezer, de minidriver, de sleutelcontainers, de PIN-verificatie en de certificaatketen.

## Belangrijkste onderdelen en parameters

Windows 11 bevat standaard de `Identity Device (NIST SP 800-73 [PIV])` inbox-minidriver. Voor geavanceerde functies zoals sleutelgeneratie op de kaart of specifieke YubiKey-slots wordt daarnaast vaak de leveranciers-minidriver (zoals de YubiKey Smart Card Minidriver) geïnstalleerd.

| Onderdeel | Type | Functie |
| --- | --- | --- |
| `SCardSvr` | Windows-service | Smart Card-service; beheert toegang tot alle fysieke en virtuele lezers |
| `SCPolicySvc` | Windows-service | Smart Card Removal Policy; vergrendelt werkstation bij verwijderen kaart |
| `certutil -scinfo` | Diagnostisch commando | Test lezer, kaartstatus, certificaten, keten en voert een PIN/handtekeningtest uit |
| `certutil -scinfo -silent` | Diagnostisch commando | Leest kaart- en certificaatinformatie uit zonder om de PIN te vragen |
| `certutil -scroots` | Beheercommando | Toont of beheert rootcertificaten die op een smartcard zijn opgeslagen |

## Stappenplan en commando's

Controleer eerst of de vereiste Smart Card-services draaien en of Windows de USB-lezer of het PIV-token op apparaatniveau herkent.

```powershell safe
# Stap 1: Status van Smart Card-services en aangesloten lezers controleren
Get-Service -Name SCardSvr, SCPolicySvc | Select-Object Name, Status, StartType

Get-PnpDevice -Class SmartCardReader, SmartCard -ErrorAction SilentlyContinue |
    Select-Object Status, Class, FriendlyName, InstanceId
```

Voer daarna een niet-interactieve uitlezing uit met `certutil -scinfo -silent` om te controleren of Windows de kaart, de ATR (Answer To Reset) en de aanwezige certificaten kan uitlezen.

```cmd safe
:: Stap 2: Smartcard en certificaten uitlezen zonder PIN-prompt
certutil -scinfo -silent
```

Voer tot slot de volledige interactieve test uit. Windows vraagt hierbij om de smartcard-PIN en test of de privésleutel op de chip daadwerkelijk een cryptografische handtekening kan zetten.

```cmd safe
:: Stap 3: Volledige smartcard-diagnose inclusief PIN- en sleuteltest
certutil -scinfo
```

## Voorbeeld

Hieronder zie je een ingekorte uitvoer van `certutil -scinfo -silent` bij een correct werkende YubiKey in PIV-modus op Windows 11.

```text output
The Microsoft Smart Card Resource Manager is running.
Current reader/card status:
Readers: 1
  0: Yubico YubiKey OTP+FIDO+CCID 0
--- Reader: Yubico YubiKey OTP+FIDO+CCID 0
--- Status: SCARD_STATE_PRESENT | SCARD_STATE_INUSE
--- Status: The card is available for use.
---   Card: Identity Device (NIST SP 800-73 [PIV])
---    ATR: 3b fd 13 00 00 81 31 fe 15 80 73 c0 21 c0 57 59 75 62 69 4b 65 79 40

=======================================================
Analyzing card in reader: Yubico YubiKey OTP+FIDO+CCID 0
SCardGetCardTypeProviderName: Microsoft Base Smart Card Crypto Provider
Provider = Microsoft Base Smart Card Crypto Provider
Key Container = (default) [Default Container]
  KeySet = AT_KEYEXCHANGE
  Signature test PASSED
  Cert is valid: CN=Jan Bakker (Admin)
Done.
CertUtil: -SCInfo command completed successfully.
```

## Veelvoorkomende fouten

- **`The Microsoft Smart Card Resource Manager is not running`**: de `SCardSvr`-service is gestopt of uitgeschakeld. Start de service en controleer of Plug and Play-beleid geen USB-lezers blokkeert.
- **Kaart zichtbaar als `Unknown` of geen certificaat gevonden**: het PIV-applet op de YubiKey is leeg, uitgeschakeld via YubiKey Manager, of de vereiste minidriver ontbreekt. Controleer het apparaat in Apparaatbeheer onder *Smartcards*.
- **Handtekeningtest slaagt maar Windows-aanmelding faalt**: het certificaat op de smartcard mist de juiste Enhanced Key Usage (`Smart Card Logon`, OID `1.3.6.1.4.1.311.20.2.2`), of de client kan de CRL/OCSP van de uitgevende CA niet bereiken.
- **Smartcard werkt lokaal wel maar niet over RDP**: in de RDP-client is het doorsturen van smartcards niet aangevinkt onder *Lokale bronnen -> Meer -> Smartcards*, of een GPO blokkeert smartcard-redirection.

## Controle achteraf

Bevestig dat het certificaat op de smartcard ook automatisch in de persoonlijke winkel van de huidige gebruiker (`CurrentUser\My`) is gepropageerd door de Certificate Propagation Service (`CertPropSvc`).

```powershell safe
# Controleren of CertPropSvc draait en of het smartcardcertificaat zichtbaar is
Get-Service -Name CertPropSvc | Select-Object Name, Status, StartType
Get-ChildItem -Path Cert:\CurrentUser\My |
    Where-Object { $_.HasPrivateKey -eq $true } |
    Select-Object Subject, NotAfter, Thumbprint
```

---
id: win-id-passkeys-windows-11-webauthn
title: Passkeys (WebAuthn/FIDO2) op Windows 11 beheren via Windows Hello
category: windows
subcategory: Beveiliging en Endpoint
description: Beheer wachtwoordloze passkeys (WebAuthn/FIDO2) op Windows 11 via Windows Hello, controleer TPM-vereisten en kies tussen apparaatgebonden en gesynchroniseerde passkeys.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows, Windows Hello, WebAuthn]
tags: [passkeys, webauthn, fido2, windows hello, tpm, mfa, wachtwoordloos, windows 11, beveiligingssleutel, authenticatie]
wp: [B1-K1-W3, P2-K1-W2]
related: [windows-hello-pin-herstel, windows-dsregcmd-apparaatstatus, win-id-smartcard-piv-middleware-windows]
status: practice
errorcodes: []
source: Microsoft Learn Windows-beveiligingsdocumentatie | https://learn.microsoft.com/en-us/windows/security/identity-protection/passkeys/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Passkeys op basis van de FIDO2- en WebAuthn-standaard vervangen traditionele wachtwoorden door phishingbestendige cryptografische sleutelparen. Windows 11 biedt een ingebouwde passkey-ervaring gekoppeld aan Windows Hello en de TPM-chip, én ondersteuning voor externe FIDO2-beveiligingssleutels, smartphones (via QR-code/Bluetooth) en gekoppelde passkey-providers. Dit artikel legt uit hoe je de vereisten controleert en passkeys beheert op Windows 11.

## Belangrijkste onderdelen en parameters

Op Windows 11 kun je een passkey op verschillende manieren opslaan, afhankelijk van het beveiligingsbeleid van de organisatie (bijvoorbeeld Intune of Entra ID).

| Opslagoptie | Beveiligingsbasis | Voordeel | Aandachtspunt |
| --- | --- | --- | --- |
| Windows Hello (lokaal) | TPM 2.0 + PIN/biometrie | Hoogste apparaatbinding, geen externe hardware nodig | Apparaatgebonden; bij laptopwissel opnieuw registreren |
| FIDO2-beveiligingssleutel | Externe USB/NFC-token | Werkt op meerdere apparaten, ideaal voor admin-accounts | Fysieke sleutel kan kwijtraken (altijd reservesleutel) |
| Smartphone (hybride/QR) | Cross-device Bluetooth + QR | Gebruikt bestaande passkeys op iOS/Android | Vereist Bluetooth op zowel Windows 11 als telefoon |
| Passkey-provider (Windows 11 24H2+) | Gekoppelde wachtwoordmanager | Gesynchroniseerde passkeys over apparaten heen | Moet expliciet zijn toegestaan binnen zakelijk beleid |

## Stappenplan en commando's

Controleer eerst via PowerShell of het werkstation beschikt over een actieve TPM 2.0-chip en of de Windows Hello-services (`NgcSvc` en `NgcCtnrSvc`) actief zijn.

```powershell safe
# Stap 1: TPM-status en Microsoft Passport (Windows Hello) services controleren
Get-Tpm | Select-Object TpmPresent, TpmReady, TpmEnabled, TpmActivated

Get-Service -Name NgcSvc, NgcCtnrSvc | Select-Object Name, Status, StartType
```

Controleer bij zakelijke Entra ID-apparaten ook de status van Windows Hello for Business (`NgcSet`) met `dsregcmd /status`.

```cmd safe
:: Stap 2: Controleren of Windows Hello for Business actief is op het apparaat
dsregcmd /status | findstr /I "AzureAdJoined NgcSet Prt"
```

Open vervolgens rechtstreeks de Windows 11-instellingenpagina voor opgeslagen passkeys om bestaande passkeys te bekijken, te testen of te verwijderen.

```powershell safe
# Stap 3: Windows 11 Instellingen voor opgeslagen passkeys openen
Start-Process "ms-settings:savedpasskeys"
```

Wil je ook een fysieke FIDO2-beveiligingssleutel (PIN instellen of resetten) of Windows Hello-aanmeldopties beheren, open dan het scherm Aanmeldingsopties.

```powershell safe
# Optioneel: Aanmeldingsopties en Beveiligingssleutel-beheer openen
Start-Process "ms-settings:signinoptions"
```

## Voorbeeld

Onderstaande voorbeelduitvoer bevestigt dat TPM 2.0 gereed is, de Windows Hello-services draaien en het apparaat geregistreerd is in Entra ID met een actieve NGC-sleutelcontainer.

```text output
TpmPresent TpmReady TpmEnabled TpmActivated
---------- -------- ---------- ------------
      True     True       True         True

Name       Status  StartType
----       ------  ---------
NgcSvc     Running    Manual
NgcCtnrSvc Running    Manual

AzureAdJoined : YES
NgcSet : YES
AzureAdPrt : YES
```

## Veelvoorkomende fouten

- **Optie voor Windows Hello-passkey verschijnt niet in de browser**: Windows Hello is nog niet geconfigureerd (geen PIN ingesteld) of TPM is uitgeschakeld in het BIOS/UEFI. Stel eerst een Windows Hello-PIN in via `ms-settings:signinoptions`.
- **Inloggen met telefoon via QR-code mislukt**: Bluetooth is uitgeschakeld op het Windows 11-werkstation of wordt geblokkeerd door een Intune-beleidsregel. Cross-device WebAuthn vereist actieve Bluetooth op beide apparaten voor nabijheidscontrole.
- **Passkey verwijderd op Windows 11 maar website vraagt er nog om**: het verwijderen van een passkey in `ms-settings:savedpasskeys` verwijdert alleen de lokale privésleutel. Verwijder het bijbehorende publieke deel ook in de beveiligingsinstellingen van de website of Entra ID.
- **Zakelijke gebruiker mag geen gesynchroniseerde passkey-provider gebruiken**: organisaties beperken via Entra ID Authentication Methods (FIDO2/Passkey attestation) vaak het gebruik tot apparaatgebonden sleutels of goedgekeurde AAGUID's. Controleer het bedrijfsbeleid voordat je een derde partij koppelt.

## Controle achteraf

Verifieer na het aanmaken of opschonen van een passkey dat de juiste vermeldingen zichtbaar zijn in `ms-settings:savedpasskeys` en test een aanmelding in een InPrivate-browservenster zonder wachtwoord in te voeren.

```powershell safe
# Instellingenscherm opnieuw openen ter controle van de actieve passkeys
Start-Process "ms-settings:savedpasskeys"
```
