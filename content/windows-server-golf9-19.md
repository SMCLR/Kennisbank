---
id: wsrv-adfs-relying-party-trust-claims
title: AD FS Relying Party Trust en Claim Issuance Policies configureren en controleren
category: windows-server
subcategory: Active Directory Federation Services
description: Configureer een Relying Party Trust en Claim Issuance Rules in AD FS met PowerShell en controleer de uitgegeven claims voor federatieve applicaties.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, AD FS, SAML, Active Directory]
tags: [adfs, relying party trust, claims, claim rules, saml, federatie, sso, authenticatie, powershell, windows server]
wp: [P2-K1-W1, P2-K1-W2]
related: [wsrv-adfs-token-signing-certificaat-rollover, wsrv-adfs-wap-web-application-proxy, ad-kerberos-spn-setspn-delegation-beheer]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Active Directory Federation Services (AD FS) maakt Single Sign-On (SSO) mogelijk voor webapplicaties binnen en buiten het bedrijfsnetwerk via standaarden zoals SAML 2.0, WS-Federation en OpenID Connect. Om een applicatie te laten vertrouwen op tokens van jouw AD FS-farm, richt je een Relying Party Trust (RPT) in die de endpoints, het versleutelingscertificaat en de toegestane claimregels vastlegt.

Via Claim Issuance Transform Rules bepaal je welke Active Directory-attributen (zoals `UserPrincipalName`, e-mailadres en groepslidmaatschappen) worden omgezet naar claims in het uitgegeven token. Door dit via PowerShell te beheren voorkom je typefouten in de AD FS Management Console en maak je de configuratie reproduceerbaar tussen test- en productieomgevingen.

| Cmdlet | Functie | Belangrijkste parameters |
| --- | --- | --- |
| `Add-AdfsRelyingPartyTrust` | Maakt een nieuwe Relying Party Trust aan | `-Name`, `-MetadataUrl`, `-Identifier` |
| `Set-AdfsRelyingPartyTrust` | Wijzigt claimregels, algoritme of autorisatie | `-TargetName`, `-IssuanceTransformRules`, `-SignatureAlgorithm` |
| `Update-AdfsRelyingPartyTrust` | Vernieuwt endpoints en certificaten uit metadata | `-TargetName` |
| `Get-AdfsRelyingPartyTrust` | Toont status, identifiers en actieve claimregels | `-Name` |
| `Get-AdfsClaimDescription` | Overzicht van bekende claim-URI's in AD FS | `-Name`, `-ClaimType` |

Gebruik bij voorkeur een `-MetadataUrl` wanneer de applicatie een federatiemetadata-endpoint aanbiedt, zodat je certificaten en SAML-endpoints automatisch kunt bijwerken met `Update-AdfsRelyingPartyTrust`.

## Stappenplan

Controleer eerst op de primaire AD FS-server welke Relying Party Trusts al aanwezig zijn en of de metadata-URL bereikbaar is vanaf de server.

```powershell safe
Get-AdfsRelyingPartyTrust | Select-Object Name, Enabled, Identifier, MetadataUrl
Test-NetConnection -ComputerName "app.contoso.nl" -Port 443
```

Maak daarna de Relying Party Trust aan op basis van de federatiemetadata van de doelapplicatie en stel SHA-256 als handtekeningalgoritme in.

```powershell change admin
Add-AdfsRelyingPartyTrust `
    -Name "Portaal-Contoso" `
    -MetadataUrl "https://app.contoso.nl/FederationMetadata/2007-06/FederationMetadata.xml" `
    -MonitoringEnabled $true `
    -AutoUpdateEnabled $true `
    -SignatureAlgorithm "http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"
```

Definieer vervolgens de Claim Issuance Transform Rules om het e-mailadres als Name ID en het Active Directory-groepslidmaatschap als rolclaim mee te sturen.

```powershell change admin
$claimRules = @'
@RuleTemplate = "LdapClaims"
@RuleName = "AD Attributen naar Claims"
c:[Type == "http://schemas.microsoft.com/ws/2008/06/identity/claims/windowsaccountname", Issuer == "AD AUTHORITY"]
 => issue(store = "Active Directory", types = ("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress", "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"), query = ";mail,tokenGroups;{0}", param = c.Value);

@RuleTemplate = "MapClaims"
@RuleName = "E-mail naar NameID"
c:[Type == "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"]
 => issue(Type = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier", Issuer = c.Issuer, OriginalIssuer = c.OriginalIssuer, Value = c.Value, ValueType = c.ValueType, Properties["http://schemas.xmlsoap.org/ws/2005/05/identity/claimproperties/format"] = "urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress");
'@

Set-AdfsRelyingPartyTrust -TargetName "Portaal-Contoso" -IssuanceTransformRules $claimRules
```

## Voorbeeld

Onderstaande uitvoer toont de controle van de aangemaakte Relying Party Trust en een geslaagde metadatavernieuwing op `SRV-ADFS01.contoso.local`.

```text output
PS C:\> Get-AdfsRelyingPartyTrust -Name "Portaal-Contoso" | Select-Object Name, Enabled, Identifier, SignatureAlgorithm, AutoUpdateEnabled

Name               : Portaal-Contoso
Enabled            : True
Identifier         : {https://app.contoso.nl/saml}
SignatureAlgorithm : http://www.w3.org/2001/04/xmldsig-more#rsa-sha256
AutoUpdateEnabled  : True

PS C:\> Update-AdfsRelyingPartyTrust -TargetName "Portaal-Contoso"
PS C:\> (Get-AdfsRelyingPartyTrust -Name "Portaal-Contoso").LastUpdateTime

woensdag 9 december 2026 14:22:18
```

## Veelvoorkomende fouten

- **Ontbrekend NameID-formaat bij SAML-applicaties:** Wanneer de applicatie expliciet `emailAddress` of `persistent` verwacht maar de Transform Rule geen `Properties[".../format"]` instelt, weigert de Service Provider het SAML-token. Voeg het exacte formaat toe in een aparte Transform Rule.
- **Verkeerde Identifier (Entity ID):** Een verschil in hoofdletters of een afsluitende slash (`/`) in de Relying Party Identifier veroorzaakt Event ID 364 in het AD FS Admin-logboek. Vergelijk de Identifier teken voor teken met de metadata van de applicatie.
- **Geblokkeerde autorisatie door Access Control Policy:** Zonder gekoppelde Access Control Policy (bijvoorbeeld `Permit everyone` of een specifieke AD-groep) krijgen gebruikers een toegang-geweigerd melding ondanks geldige inloggegevens.
- **Leeg AD-attribuut bij gebruiker:** Als het attribuut `mail` leeg is op het gebruikersobject in Active Directory, geeft de LDAP-claimregel geen claim uit en faalt de aanmelding bij de applicatie.

## Controle achteraf

Controleer de actieve claimregels, de gekoppelde Access Control Policy en eventuele fouten in het AD FS Admin-eventlog na een testaanmelding.

```powershell safe
Get-AdfsRelyingPartyTrust -Name "Portaal-Contoso" |
    Select-Object Name, Enabled, AccessControlPolicyName, LastUpdateTime, IssuanceTransformRules

Get-WinEvent -LogName "AD FS/Admin" -MaxEvents 10 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Controleer dat `Enabled` op `True` staat, `AccessControlPolicyName` is gevuld en er geen nieuwe foutmeldingen met Event ID 364 of 501 in het AD FS Admin-logboek verschijnen tijdens een testlogin.
---
id: wsrv-adfs-token-signing-certificaat-rollover
title: AD FS Token-Signing en Token-Decrypting certificaten vernieuwen (AutoCertificateRollover)
category: windows-server
subcategory: Active Directory Federation Services
description: Beheer en vernieuw AD FS Token-Signing en Token-Decrypting certificaten veilig via AutoCertificateRollover zonder uitval van gekoppelde applicaties.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, AD FS, PKI, Certificaten]
tags: [adfs, token-signing, token-decrypting, autocertificaterollover, certificaat vernieuwen, federatie, sso, powershell, windows server]
wp: [P2-K1-W1, P2-K2-W2]
related: [wsrv-adfs-relying-party-trust-claims, wsrv-adfs-wap-web-application-proxy, adcs-enterprise-ca-concept-installatie]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

AD FS ondertekent elk uitgegeven beveiligingstoken met het primaire Token-Signing certificaat en gebruikt het Token-Decrypting certificaat om versleutelde tokens van vertrouwde partners te ontcijferen. Als een Token-Signing certificaat verloopt of onverwacht wisselt zonder dat Relying Parties het nieuwe publieke certificaat hebben ingelezen, kunnen gebruikers niet meer inloggen op gekoppelde applicaties.

Standaard beheert AD FS deze zelfondertekende certificaten automatisch via `AutoCertificateRollover`. Enkele dagen voor de vervaldatum maakt AD FS een nieuw secundair certificaat aan, publiceert dit in de federatiemetadata en promoveert het enkele dagen later tot primair certificaat. Voor applicaties die geen automatische metadata-vernieuwing ondersteunen, moet je dit tijdvenster ruim genoeg instellen en het nieuwe certificaat tijdig aanleveren.

| AD FS-eigenschap | Standaardwaarde | Betekenis |
| --- | --- | --- |
| `AutoCertificateRollover` | `True` | Schakelt automatische generatie en promotie in |
| `CertificateDuration` | `365` dagen | Geldigheidsduur van nieuwe zelfondertekende certificaten |
| `CertificateGenerationThreshold` | `20` dagen | Aantal dagen voor vervaldatum waarop secundair certificaat ontstaat |
| `CertificatePromotionThreshold` | `5` dagen | Aantal dagen na generatie waarop secundair certificaat primair wordt |
| `CertificateCriticalThreshold` | `2` dagen | Drempel voor noodvernieuwing als certificaat bijna verloopt |

Pas `CertificateGenerationThreshold` en `CertificatePromotionThreshold` aan wanneer je externe SaaS-applicaties gebruikt waarvoor je het nieuwe publieke certificaat handmatig moet uploaden.

## Stappenplan

Controleer eerst de huidige status en vervaldatums van de Token-Signing en Token-Decrypting certificaten en bekijk de rollover-instellingen op de primaire AD FS-server.

```powershell safe
Get-AdfsProperties | Select-Object AutoCertificateRollover, CertificateDuration,
    CertificateGenerationThreshold, CertificatePromotionThreshold, CertificateRolloverInterval

Get-AdfsCertificate | Select-Object CertificateType, IsPrimary, Thumbprint,
    @{Name='NotAfter';Expression={$_.Certificate.NotAfter}}
```

Wil je een langere overgangsperiode instellen zodat beheerders van externe applicaties 15 dagen de tijd hebben om het nieuwe secundaire certificaat te importeren voordat het primair wordt, pas dan de drempelwaarden aan.

```powershell change admin
Set-AdfsProperties `
    -AutoCertificateRollover $true `
    -CertificateDuration 365 `
    -CertificateGenerationThreshold 30 `
    -CertificatePromotionThreshold 15
```

Wanneer je de rollover gecontroleerd wilt forceren (bijvoorbeeld na een vermoedelijke sleutelcompromittering of om vooraf een secundair certificaat te genereren), gebruik dan `Update-AdfsCertificate`. Zonder `-Urgent` wordt alleen een secundair certificaat toegevoegd; met `-Urgent` wordt het nieuwe certificaat direct primair.

```powershell danger admin
# Alleen secundair certificaat genereren (aanbevolen voor gecontroleerde uitrol)
Update-AdfsCertificate -CertificateType Token-Signing
Update-AdfsCertificate -CertificateType Token-Decrypting

# Alleen gebruiken bij noodgevallen: directe promotie naar primair certificaat
# Update-AdfsCertificate -CertificateType Token-Signing -Urgent
```

Exporteer het publieke certificaat (`.cer`) van het nieuwe secundaire Token-Signing certificaat voor applicaties zonder automatische metadata-sync.

```powershell safe
$secCert = (Get-AdfsCertificate -CertificateType Token-Signing | Where-Object { -not $_.IsPrimary }).Certificate
Export-Certificate -Cert $secCert -FilePath "C:\Temp\ADFS-TokenSigning-Nieuw.cer"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-ADFS01.contoso.local` laat zien dat zowel een primair als een nieuw secundair Token-Signing certificaat actief zijn in de AD FS-farm.

```text output
PS C:\> Get-AdfsCertificate -CertificateType Token-Signing | Select-Object CertificateType, IsPrimary, Thumbprint, @{Name='NotAfter';Expression={$_.Certificate.NotAfter}}

CertificateType IsPrimary Thumbprint                               NotAfter
--------------- --------- ----------                               --------
Token-Signing        True 8B4F2A91C0E1442D7F8E1A2299C3B401A7E2D100 15-1-2027 10:00:00
Token-Signing       False 3C9D11E4F7A28019B5C6D4E3F2A10987B6C5D4E3 9-12-2027 14:35:12

PS C:\> (Invoke-WebRequest -Uri "https://sts.contoso.nl/FederationMetadata/2007-06/FederationMetadata.xml" -UseBasicParsing).StatusCode
200
```

## Veelvoorkomende fouten

- **`-Urgent` te vroeg gebruiken:** Door direct `-Urgent` uit te voeren vervang je het primaire certificaat voordat Relying Parties het nieuwe publieke certificaat kennen. Hierdoor falen SAML- en WS-Fed-aanmeldingen direct bij alle applicaties met statische certificaatconfiguratie.
- **Uitgeschakelde AutoCertificateRollover vergeten:** Wanneer organisaties vroeger een CA-uitgegeven Token-Signing certificaat hebben ingesteld en `AutoCertificateRollover` op `False` hebben gezet, wordt het certificaat nooit automatisch vernieuwd en treedt bij verloop een volledige SSO-storing op.
- **Alleen op een secundaire AD FS-node uitvoeren:** Wijzigingen met `Set-AdfsProperties` en `Update-AdfsCertificate` moeten op de primaire AD FS-server (WID-farm) of een node met schrijfrechten op de SQL-configuratiedatabase worden uitgevoerd.
- **Microsoft Entra ID niet gesynchroniseerd:** Als AD FS gekoppeld is aan Microsoft Entra ID via federatie, controleer dan of Microsoft Entra Connect de nieuwe certificaten automatisch bijwerkt of voer handmatig een federatie-update uit.

## Controle achteraf

Verifieer dat de federatiemetadata beide certificaten (primair en secundair) bevatten en controleer de AD FS-eventlogs op waarschuwingen rondom certificaten.

```powershell safe
Get-AdfsCertificate | Select-Object CertificateType, IsPrimary,
    @{Name='Subject';Expression={$_.Certificate.Subject}},
    @{Name='NotAfter';Expression={$_.Certificate.NotAfter}}

Get-WinEvent -LogName "AD FS/Admin" -MaxEvents 15 |
    Where-Object { $_.Id -in 385, 386, 387, 388, 389 } |
    Select-Object TimeCreated, Id, Message
```

Controleer dat het nieuwe secundaire certificaat een geldigheidsduur van een jaar heeft en dat de metadata-URL `https://sts.contoso.nl/FederationMetadata/2007-06/FederationMetadata.xml` zonder fouten bereikbaar is.
---
id: wsrv-adfs-wap-web-application-proxy
title: Web Application Proxy (WAP) koppelen aan AD FS voor externe publicatie
category: windows-server
subcategory: Active Directory Federation Services
description: Installeer en koppel een Web Application Proxy-server in de DMZ aan een interne AD FS-farm en publiceer webapplicaties veilig extern.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, AD FS, WAP, Reverse Proxy]
tags: [wap, web application proxy, adfs, dmz, reverse proxy, preauthentication, tls, ssl, externe publicatie, windows server]
wp: [P2-K1-W1, P2-K1-W2]
related: [wsrv-adfs-relying-party-trust-claims, wsrv-adfs-token-signing-certificaat-rollover, adcs-enterprise-ca-concept-installatie]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Web Application Proxy (WAP) fungeert als reverse proxy in het DMZ-netwerk tussen externe gebruikers en de interne AD FS-farm. De WAP-server staat bewust niet in het Active Directory-domein, zodat bij een eventuele inbraak in de DMZ geen domeinaccount of AD-replicatie direct wordt blootgesteld.

Naast het doorgeven van AD FS-authenticatieverkeer (poort 443) kan WAP ook interne webapplicaties extern publiceren met voorafgaande authenticatie via AD FS (`ADFS`) of directe doorgifte (`PassThrough`). Alle communicatie tussen de WAP-server en de AD FS-farm verloopt via HTTPS op basis van een vertrouwd SSL/TLS-certificaat en een automatisch beheerd Proxy Trust-certificaat.

| Publicatiemodus | Authenticatie op WAP | Geschikt voor |
| --- | --- | --- |
| `ADFS` | Gebruiker logt eerst in bij AD FS voordat verkeer intern mag | Claims-aware apps en apps met Kerberos Constrained Delegation |
| `PassThrough` | Geen voorafgaande controle door WAP | Applicaties die zelf eigen authenticatie of SAML/OIDC afhandelen |

Zorg dat op de WAP-server hetzelfde publieke SSL-certificaat (inclusief privésleutel) voor de AD FS-servicenaam (bijvoorbeeld `sts.contoso.nl`) is geïnstalleerd in `Cert:\LocalMachine\My` als op de interne AD FS-servers.

## Stappenplan

Controleer eerst op de DMZ-server (`SRV-WAP01`) of de interne AD FS-naam via DNS of hosts-bestand correct naar de interne loadbalancer of AD FS-server verwijst, of poort 443 bereikbaar is en of het TLS-certificaat aanwezig is.

```powershell safe
Resolve-DnsName -Name "sts.contoso.nl"
Test-NetConnection -ComputerName "sts.contoso.nl" -Port 443
Get-ChildItem -Path Cert:\LocalMachine\My | Select-Object Subject, Thumbprint, NotAfter, HasPrivateKey
```

Installeer de Windows-functie Web Application Proxy (onderdeel van Remote Access) inclusief de beheertools.

```powershell change admin
Install-WindowsFeature -Name Web-Application-Proxy -IncludeManagementTools
```

Koppel de WAP-server aan de AD FS-farm met `Install-WebApplicationProxy`. Geef bij de credential-prompt een account op dat lokaal beheerder is op de primaire AD FS-server (dit account wordt eenmalig gebruikt om het Proxy Trust-certificaat op te halen).

```powershell change admin
$adfsCred = Get-Credential
$certThumbprint = (Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object { $_.Subject -like "*sts.contoso.nl*" } |
    Select-Object -First 1).Thumbprint

Install-WebApplicationProxy `
    -FederationServiceName "sts.contoso.nl" `
    -FederationServiceTrustCredential $adfsCred `
    -CertificateThumbprint $certThumbprint
```

Publiceer daarna een interne webapplicatie via WAP met AD FS-preauthenticatie.

```powershell change admin
Add-WebApplicationProxyApplication `
    -Name "Intranet-Extern" `
    -ExternalUrl "https://intranet.contoso.nl/" `
    -BackendServerUrl "https://srv-web01.contoso.local/" `
    -ExternalCertificateThumbprint $certThumbprint `
    -ExternalPreauthentication ADFS `
    -ADFSRelyingPartyName "Portaal-Contoso"
```

## Voorbeeld

Onderstaande uitvoer toont de configuratie en gezondheidscontrole op `SRV-WAP01` na een geslaagde koppeling met `sts.contoso.nl`.

```text output
PS C:\> Get-WebApplicationProxyConfiguration | Select-Object ADFSUrl, ConnectedServersName, ConfigurationChangesPollingIntervalSec

ADFSUrl                                : https://sts.contoso.nl/
ConnectedServersName                   : {SRV-WAP01}
ConfigurationChangesPollingIntervalSec : 30

PS C:\> Get-WebApplicationProxyHealth

Component         State   Error
---------         -----   -----
AD FS Proxy       OK
Web Application   OK
```

## Veelvoorkomende fouten

- **Verkeerde DNS-resolutie vanaf de DMZ:** Als `sts.contoso.nl` op de WAP-server naar het externe IP-adres van de WAP zelf verwijst in plaats van naar de interne AD FS-server, faalt de koppeling in een lus. Stel split-brain DNS of een interne DNS-doorverwijzing in.
- **Certificaatketen niet vertrouwd:** Wanneer de AD FS-server een intern CA-certificaat gebruikt dat niet in `Trusted Root Certification Authorities` op de WAP-server staat, mislukt `Install-WebApplicationProxy` met een TLS-vertrouwensfout. Importeer eerst het Root CA-certificaat.
- **Klokafwijking tussen DMZ en domein:** Een tijdsverschil van meer dan 5 minuten tussen de WAP-server en AD FS zorgt voor ongeldige tokens en mislukte trust-vernieuwing. Synchroniseer de WAP-server via NTP met een betrouwbare tijdbron.
- **TLS 1.2 niet consistent ingeschakeld:** Als AD FS alleen TLS 1.2 toestaat maar op de WAP-server sterke cryptografie in .NET of Schannel niet is geactiveerd, mislukt de initiële proxy-registratie.

## Controle achteraf

Controleer de status van de WAP-service, de gepubliceerde applicaties en de verbinding met AD FS.

```powershell safe
Get-Service -Name appproxysvc | Select-Object Name, Status, StartType
Get-WebApplicationProxyHealth
Get-WebApplicationProxyApplication | Select-Object Name, ExternalUrl, BackendServerUrl, ExternalPreauthentication
```

Controleer dat `appproxysvc` de status `Running` heeft, alle componenten in `Get-WebApplicationProxyHealth` op `OK` staan en de AD FS-aanmeldpagina extern bereikbaar is via `https://sts.contoso.nl/adfs/ls/idpinitiatedsignon.aspx` (indien ingeschakeld voor testen).
---
id: wsrv-adcs-ndes-scep-intune-concept
title: Network Device Enrollment Service (NDES) en SCEP-integratie met Microsoft Intune
category: windows-server
subcategory: Active Directory Certificate Services
description: Begrijp en configureer Network Device Enrollment Service (NDES) voor SCEP-certificaatuitgifte in combinatie met Microsoft Intune op Windows Server.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, AD CS, NDES, SCEP, Microsoft Intune, IIS]
tags: [ndes, scep, intune, adcs, certificaten, mdm, pkcs, iis, windows server, authenticatie]
wp: [P2-K1-W1, P2-K1-W2]
related: [adcs-enterprise-ca-concept-installatie, windows-server-adcs-web-enrollment-ndces-risicos, intune-apparaatbeheer-concept, wsrv-ad-radius-wifi-machine-certificaten]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Mobiele apparaten (iOS, Android, macOS) en niet-domeingekoppelde Windows-werkstations kunnen geen gebruikmaken van standaard Active Directory auto-enrollment voor certificaten. Met de Network Device Enrollment Service (NDES) biedt Active Directory Certificate Services (AD CS) ondersteuning voor het Simple Certificate Enrollment Protocol (SCEP), zodat apparaten via HTTPS een certificaat kunnen aanvragen voor Wi-Fi (802.1X), VPN of e-mail.

In combinatie met Microsoft Intune fungeert de NDES-server als tussenstation tussen Intune en de interne Enterprise Issuing CA. Intune stuurt een uniek SCEP-profiel met een eenmalige challenge naar het apparaat; het apparaat dient zijn Certificate Signing Request (CSR) in via een externe proxy (zoals Microsoft Entra Application Proxy) bij NDES, waarna de Intune Certificate Connector de challenge valideert en NDES het certificaat bij de Issuing CA opvraagt.

| Component | Rol in de SCEP-keten | Belangrijke vereiste |
| --- | --- | --- |
| Enterprise Issuing CA | Ondertekent en verstrekt het eindcertificaat | Geconfigureerd SCEP-certificaatsjabloon zonder handmatige goedkeuring |
| NDES-server (Windows Server + IIS) | Ontvangt SCEP-verzoeken op `/certsrv/mscep/mscep.dll` | Dedicated member server, nooit op de CA zelf installeren |
| NDES-serviceaccount | Vraagt namens apparaten certificaten aan bij de CA | `Read` en `Enroll` op het SCEP-sjabloon en lid van `IIS_IUSRS` |
| Intune Certificate Connector | Valideert Intune-challenges via Policy Module | Uitgaande HTTPS-toegang (poort 443) naar Microsoft Intune |
| Entra Application Proxy / Reverse Proxy | Publiceert het NDES-endpoint extern | Geen pre-authenticatie (PassThrough) op het SCEP-pad |

Plaats NDES altijd op een afzonderlijke Windows Server-member server en niet op de Issuing CA zelf, zodat IIS en inkomend HTTPS-verkeer het aanvalsoppervlak van de CA niet vergroten.

## Stappenplan

Controleer eerst op de NDES-server (`SRV-NDES01`) of de doel-CA bereikbaar is en of het vooraf aangemaakte SCEP-certificaatsjabloon door de CA wordt uitgegeven.

```powershell safe
certutil -ping -config "SRV-CA01.contoso.local\Contoso-Issuing-CA"
Get-WindowsFeature -Name ADCS-Device-Enrollment, Web-Server
```

Installeer de NDES-rolservice inclusief vereiste IIS-onderdelen en configureer NDES met een dedicated domeinserviceaccount.

```powershell change admin
Install-WindowsFeature -Name ADCS-Device-Enrollment, Web-Server, Web-Filtering, Web-Metabase, Web-WMI -IncludeManagementTools

$svcPass = Read-Host -Prompt "Wachtwoord voor CONTOSO\svc_ndes" -AsSecureString

Install-AdcsNetworkDeviceEnrollmentService `
    -ServiceAccountName "CONTOSO\svc_ndes" `
    -ServiceAccountPassword $svcPass `
    -CAConfig "SRV-CA01.contoso.local\Contoso-Issuing-CA" `
    -RAName "Contoso-NDES-RA" `
    -SigningProviderName "Microsoft Strong Cryptographic Provider" `
    -SigningKeyLength 2048 `
    -EncryptionProviderName "Microsoft Strong Cryptographic Provider" `
    -EncryptionKeyLength 2048 `
    -Force
```

Stel in het register het aangepaste SCEP-certificaatsjabloon in (gebruik de exacte sjabloonnaam, niet de weergavenaam) en herstart IIS.

```powershell change admin
$mscepPath = "HKLM:\SOFTWARE\Microsoft\Cryptography\MSCEP"
Set-ItemProperty -Path $mscepPath -Name "SignatureTemplate" -Value "Intune-SCEP-Device"
Set-ItemProperty -Path $mscepPath -Name "EncryptionTemplate" -Value "Intune-SCEP-Device"
Set-ItemProperty -Path $mscepPath -Name "GeneralPurposeTemplate" -Value "Intune-SCEP-Device"
iisreset
```

## Voorbeeld

Onderstaande uitvoer op `SRV-NDES01.contoso.local` laat de geregistreerde sjabloonwaarden in het register en de actieve RA-certificaten zien.

```text output
PS C:\> Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Cryptography\MSCEP" | Select-Object SignatureTemplate, EncryptionTemplate, GeneralPurposeTemplate

SignatureTemplate  EncryptionTemplate GeneralPurposeTemplate
-----------------  ------------------ ----------------------
Intune-SCEP-Device Intune-SCEP-Device Intune-SCEP-Device

PS C:\> Get-ChildItem -Path Cert:\LocalMachine\My | Select-Object Subject, NotAfter

Subject                                        NotAfter
-------                                        --------
CN=Contoso-NDES-RA                             9-12-2028 15:10:04
CN=Contoso-NDES-RA                             9-12-2028 15:10:05
CN=ndes.contoso.nl                             15-11-2027 23:59:59
```

## Veelvoorkomende fouten

- **HTTP 404.15 (Query string too long) in IIS:** SCEP-verzoeken bevatten lange base64-gecodeerde CSR-parameters in de URL. Verhoog in IIS Request Filtering zowel `maxQueryString` als `maxUrl` naar minimaal `65534`.
- **Weergavenaam in plaats van sjabloonnaam in het register:** In `HKLM:\SOFTWARE\Microsoft\Cryptography\MSCEP` moet de interne Template Name (zonder spaties) staan. Bij een ongeldige naam weigert NDES elke aanvraag met HTTP 500.
- **Ontbrekende SPN op het NDES-serviceaccount:** Wanneer IIS draait onder `CONTOSO\svc_ndes` zonder geldige HTTP-SPN, mislukken interne Kerberos-controles. Registreer `HTTP/srv-ndes01.contoso.local` op het serviceaccount met `setspn -S`.
- **Verlopen RA-certificaten op NDES:** De twee Registration Authority-certificaten (`CEP Encryption` en `Exchange Enrollment Agent (Offline request)`) worden niet automatisch vernieuwd. Monitor hun vervaldatum actief.

## Controle achteraf

Controleer de status van IIS, de geregistreerde sjablonen en of het NDES-endpoint reageert (een HTTP 403 zonder parameters is normaal en bevestigt dat de ISAPI-module actief is).

```powershell safe
Get-Service -Name W3SVC | Select-Object Name, Status
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Cryptography\MSCEP" |
    Select-Object SignatureTemplate, EncryptionTemplate, GeneralPurposeTemplate
Get-WinEvent -LogName "Application" -MaxEvents 10 |
    Where-Object { $_.ProviderName -like "*NetworkDeviceEnrollmentService*" } |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Controleer dat er geen foutmeldingen van `NetworkDeviceEnrollmentService` in het Application-logboek staan en dat de Intune Certificate Connector in het Microsoft Intune-beheercentrum de status `Active` toont.
---
id: wsrv-adcs-ces-cep-web-enrollment
title: Certificate Enrollment Web Services (CES/CEP) voor certificaatuitgifte buiten het domein
category: windows-server
subcategory: Active Directory Certificate Services
description: Implementeer Certificate Enrollment Policy (CEP) en Certificate Enrollment Web Service (CES) om certificaten via HTTPS uit te geven aan apparaten buiten het lokale bedrijfsnetwerk.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, AD CS, IIS, PKI]
tags: [ces, cep, adcs, web enrollment, certificaten, https, pki, autoenrollment, windows server, iis]
wp: [P2-K1-W1, P2-K1-W2]
related: [adcs-enterprise-ca-concept-installatie, adcs-certificaatsjablonen-autoenrollment, windows-server-adcs-web-enrollment-ndces-risicos, wsrv-adcs-aia-cdp-http-publicatie]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard vragen domeincomputers en -gebruikers certificaten aan bij een Enterprise CA via DCOM/RPC over het interne netwerk. Voor werkstations op afstand (zonder permanente VPN), systemen in een DMZ of computers in een ander Active Directory-forest is RPC-verkeer naar de CA niet mogelijk of ongewenst.

Certificate Enrollment Web Services lossen dit op door het certificaatproces over HTTPS (poort 443) te laten verlopen via twee samenwerkende IIS-webservices: de Certificate Enrollment Policy Web Service (CEP) levert de lijst met beschikbare certificaatsjablonen op basis van rechten, en de Certificate Enrollment Web Service (CES) fungeert als proxy voor het daadwerkelijk aanvragen en vernieuwen van certificaten bij de CA.

| Webservice | Rolservice-naam | Functie | Ondersteunde authenticatie |
| --- | --- | --- | --- |
| CEP (Policy) | `ADCS-Enroll-Web-Pol` | Levert certificaatsjablonen en beleid via HTTPS | `Kerberos`, `UserName`, `Certificate` |
| CES (Enrollment) | `ADCS-Enroll-Web-Svc` | Verwerkt certificaataanvragen en vernieuwingen | `Kerberos`, `UserName`, `Certificate` |

Kies `-AuthenticationType Certificate` met `-KeyBasedRenewal` wanneer clients zonder domeinaccount (of vanaf internet) bestaande certificaten automatisch moeten kunnen vernieuwen op basis van hun huidige geldige certificaat.

## Stappenplan

Controleer eerst op de dedicated webenrollment-server (`SRV-CES01`) of een geldig servercertificaat (met `Server Authentication` EKU) in `Cert:\LocalMachine\My` staat en of de Issuing CA bereikbaar is.

```powershell safe
Get-ChildItem -Path Cert:\LocalMachine\My | Select-Object Subject, Thumbprint, NotAfter, HasPrivateKey
certutil -ping -config "SRV-CA01.contoso.local\Contoso-Issuing-CA"
```

Installeer beide AD CS-webservices inclusief de beheertools.

```powershell change admin
Install-WindowsFeature -Name ADCS-Enroll-Web-Pol, ADCS-Enroll-Web-Svc -IncludeManagementTools
```

Configureer eerst CEP en daarna CES met het juiste TLS-certificaat. In dit voorbeeld gebruiken we `UserName` (gebruikersnaam/wachtwoord over HTTPS) zodat ook niet-domeinclients certificaten kunnen aanvragen.

```powershell change admin
$thumbprint = (Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object { $_.Subject -like "*enroll.contoso.nl*" } |
    Select-Object -First 1).Thumbprint

Install-AdcsEnrollmentPolicyWebService `
    -AuthenticationType UserName `
    -SSLCertThumbprint $thumbprint `
    -KeyBasedRenewal:$false `
    -Force

Install-AdcsEnrollmentWebService `
    -CAConfig "SRV-CA01.contoso.local\Contoso-Issuing-CA" `
    -AuthenticationType UserName `
    -SSLCertThumbprint $thumbprint `
    -RenewalOnly:$false `
    -Force
```

Configureer bij gebruik van Kerberos-authenticatie op een aparte server (niet op de CA zelf) ook Kerberos Constrained Delegation vanaf `SRV-CES01$` naar de `HOST`- en `rpcss`-SPN's van `SRV-CA01`.

## Voorbeeld

Onderstaande uitvoer op `SRV-CES01.contoso.local` toont de aangemaakte IIS-webapplicaties voor CEP en CES.

```text output
PS C:\> Import-Module WebAdministration
PS C:\> Get-WebApplication | Select-Object Path, ApplicationPool, PhysicalPath

Path                                                 ApplicationPool PhysicalPath
----                                                 --------------- ------------
/ADPolicyProvider_CEP_UsernamePassword               WSEnrollmentPol %systemroot%\systemdata\CEP\UsernamePassword
/Contoso-Issuing-CA_CES_UsernamePassword             WSEnrollmentSvc %systemroot%\systemdata\CES\Contoso-Issuing-CA_UsernamePassword
```

## Veelvoorkomende fouten

- **Ontbrekende Kerberos Constrained Delegation bij Kerberos-modus:** Wanneer CES op een aparte member server draait met `-AuthenticationType Kerberos`, kan CES geen aanvragen namens de gebruiker indienen bij de CA tenzij delegatie naar `HOST/<CA>` en `rpcss/<CA>` is toegestaan.
- **Verkeerde bindings in IIS:** Als het opgegeven SSL-certificaat niet gekoppeld is aan de juiste hostname op poort 443 of als de CRL van het servercertificaat niet bereikbaar is voor externe clients, weigert de Windows Certificate Enrollment-client de CEP-URL.
- **CES/CEP verwarren met klassieke Web Enrollment (`/certsrv`):** De oude AD CS Web Enrollment-rol (`ADCS-Web-Enrollment`) ondersteunt geen moderne auto-enrollment en is gevoelig voor NTLM-relay-aanvallen (ESC8). Gebruik CES/CEP in plaats van het klassieke `/certsrv`-portaal.
- **Verouderde beleidscache op de client:** Na het aanpassen van certificaatsjablonen zien clients de wijziging soms niet direct. Wis op de client de lokale cache met `certutil -PolicyCache delete`.

## Controle achteraf

Controleer op de server of de IIS-application pools draaien en verifieer op een client dat de CEP-URL kan worden uitgelezen.

```powershell safe
Import-Module WebAdministration
Get-WebAppPoolState -Name "WSEnrollmentPol"
Get-WebAppPoolState -Name "WSEnrollmentSvc"
Get-WebBinding -Name "Default Web Site" -Protocol "https"
```

Controleer dat beide application pools de status `Started` hebben en test op een Windows-client via `certlm.msc` (Certificate Enrollment Policies) de URI `https://enroll.contoso.nl/ADPolicyProvider_CEP_UsernamePassword/service.svc/CEP`.
---
id: wsrv-adcs-aia-cdp-http-publicatie
title: AD CS AIA- en CDP-extensies publiceren via HTTP in plaats van LDAP
category: windows-server
subcategory: Active Directory Certificate Services
description: Configureer Authority Information Access (AIA) en CRL Distribution Point (CDP) via HTTP op een Enterprise CA zodat zowel interne als externe clients certificaten betrouwbaar kunnen valideren.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, AD CS, PKI, IIS]
tags: [adcs, aia, cdp, crl, http, ldap, pki, certificaatvalidatie, certutil, windows server]
wp: [P2-K1-W1, P2-K2-W2]
related: [adcs-enterprise-ca-concept-installatie, windows-server-adcs-crl-ocsp-intrekking, windows-server-adcs-offline-root-ca-versus-subordinate-ca, wsrv-adcs-root-ca-certificaat-vernieuwen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elk uitgegeven certificaat bevat twee cruciale extensies voor keten- en intrekkingsvalidatie: Authority Information Access (AIA) verwijst naar het bovenliggende CA-certificaat (`.crt`), en CRL Distribution Point (CDP) verwijst naar de Certificate Revocation List (`.crl`). Standaard neemt een nieuwe Active Directory Enterprise CA ook `ldap:///`-verwijzingen op in deze extensies.

Voor niet-domeingekoppelde apparaten, Linux-servers, mobiele telefoons en externe partners zijn `ldap:///`-paden onbereikbaar, wat leidt tot vertragingen (time-outs) of mislukte TLS- en 802.1X-verbindingen. Door AIA en CDP via een stabiele, niet-servergebonden HTTP-URL (zoals `http://pki.contoso.nl/CertEnroll/`) te publiceren, werkt validatie snel en universeel zonder authenticatie.

| Extensie | Bestandsformaat | Functie voor de client | Aanbevolen protocol |
| --- | --- | --- | --- |
| AIA | `.crt` | Bouwt de vertrouwensketen naar de Issuing en Root CA op | HTTP (zonder TLS/HTTPS) |
| CDP | `.crl` | Controleert of een certificaat is ingetrokken (Base + Delta CRL) | HTTP (zonder TLS/HTTPS) |
| Lokale schijf / SMB | `.crl` / `.crt` | Publicatiedoel waar de CA nieuwe CRL's wegschrijft | Lokaal pad of DFS/SMB-share |

Gebruik bewust `http://` en geen `https://` voor AIA- en CDP-URL's: als een client een HTTPS-certificaat moet valideren om een CRL op te halen, ontstaat een kip-en-ei-probleem.

## Stappenplan

Bekijk eerst de huidige AIA- en CDP-configuratie op de Issuing CA (`SRV-CA01`).

```powershell safe
Get-CACrlDistributionPoint | Format-Table Uri, PublishToServer, PublishDeltaToServer, AddToCertificateCdp -AutoSize
Get-CAAuthorityInformationAccess | Format-Table Uri, AddToCertificateAia -AutoSize
```

Verwijder onnodige `ldap:///`-vermeldingen uit nieuwe certificaten en voeg het HTTP-pad (`http://pki.contoso.nl/CertEnroll/`) en het publicatiepad op de IIS-webserver toe. De CA-computeraccount (`CONTOSO\SRV-CA01$`) moet schrijfrechten hebben op de gedeelde map `\\SRV-PKI01.contoso.local\CertEnroll$`.

```powershell change admin
# Bestaande LDAP-verwijzing uit nieuw uit te geven certificaten halen
Get-CACrlDistributionPoint | Where-Object { $_.Uri -like "ldap://*" } |
    Remove-CACrlDistributionPoint -Force

Get-CAAuthorityInformationAccess | Where-Object { $_.Uri -like "ldap://*" } |
    Remove-CAAuthorityInformationAccess -Force

# HTTP CDP toevoegen aan certificaten en Freshest CRL
Add-CACrlDistributionPoint `
    -Uri "http://pki.contoso.nl/CertEnroll/<CaName><CRLNameSuffix><DeltaCRLAllowed>.crl" `
    -AddToCertificateCdp `
    -AddToFreshestCrl `
    -Force

# SMB-publicatiepad toevoegen zodat de CA automatisch Base- en Delta-CRL's wegschrijft
Add-CACrlDistributionPoint `
    -Uri "\\SRV-PKI01.contoso.local\CertEnroll$\<CaName><CRLNameSuffix><DeltaCRLAllowed>.crl" `
    -PublishToServer `
    -PublishDeltaToServer `
    -Force

# HTTP AIA toevoegen aan uitgegeven certificaten
Add-CAAuthorityInformationAccess `
    -Uri "http://pki.contoso.nl/CertEnroll/<ServerDNSName>_<CaName><CertificateName>.crt" `
    -AddToCertificateAia `
    -Force

# CA-service herstarten en direct nieuwe CRL publiceren
Restart-Service -Name certsvc
certutil -crl
```

Zorg op de IIS-webserver (`SRV-PKI01`) dat in Request Filtering `allowDoubleEscaping="true"` is ingeschakeld op de map `/CertEnroll`, omdat Delta CRL-bestandsnamen een `+`-teken bevatten.

## Voorbeeld

Onderstaande uitvoer toont de geslaagde publicatie van de CRL en de verificatie van een uitgegeven certificaat met `certutil -verify -urlfetch`.

```text output
PS C:\> certutil -crl
CertUtil: -CRL command completed successfully.

PS C:\> certutil -verify -urlfetch C:\Temp\testcert.cer
Issuer:
    CN=Contoso-Issuing-CA
    DC=contoso
    DC=local
...
  ----------------  Certificate AIA  ----------------
  Verified "Certificate (0)" Time: 0 0.045s
    [0.0] http://pki.contoso.nl/CertEnroll/SRV-CA01.contoso.local_Contoso-Issuing-CA.crt

  ----------------  Certificate CDP  ----------------
  Verified "Base CRL (42)" Time: 0 0.031s
    [0.0] http://pki.contoso.nl/CertEnroll/Contoso-Issuing-CA.crl
  Verified "Delta CRL (42)" Time: 0 0.028s
    [0.0.0] http://pki.contoso.nl/CertEnroll/Contoso-Issuing-CA+.crl

Leaf certificate revocation check passed
CertUtil: -verify command completed successfully.
```

## Veelvoorkomende fouten

- **HTTP 404.11 op Delta CRL's door `+`-teken:** IIS blokkeert standaard URL's met een `+` (double escaping). Schakel `allowDoubleEscaping` in op de virtuele map `/CertEnroll` via IIS Manager of `appcmd`.
- **Ontbrekende schrijfrechten voor het CA-computeraccount:** Wanneer `SRV-CA01$` geen Modify-rechten heeft op de share en NTFS-map van `SRV-PKI01`, faalt `certutil -crl` stilzwijgend of met Event ID 65 in het Application-logboek.
- **Servernaam in de HTTP-URL gebruikt:** Gebruik een DNS-alias (`pki.contoso.nl`) in plaats van de servernaam (`srv-ca01.contoso.local`). Zo kun je later van webserver of CA wisselen zonder alle bestaande certificaten ongeldig te maken.
- **Oude certificaten behouden oude CDP/AIA-paden:** Wijzigingen in AIA en CDP gelden alleen voor nieuw uitgegeven of vernieuwde certificaten. Houd oude publicatiepaden bereikbaar totdat bestaande certificaten zijn verlopen.

## Controle achteraf

Controleer op een willekeurige client of zowel het CA-certificaat als de Base- en Delta-CRL via HTTP te downloaden zijn.

```powershell safe
Invoke-WebRequest -Uri "http://pki.contoso.nl/CertEnroll/Contoso-Issuing-CA.crl" -UseBasicParsing |
    Select-Object StatusCode, RawContentLength

Get-CACrlDistributionPoint | Select-Object Uri, PublishToServer, AddToCertificateCdp
Get-CAAuthorityInformationAccess | Select-Object Uri, AddToCertificateAia
```

Controleer dat de HTTP-statuscode `200` is, `RawContentLength` groter is dan 0 bytes en `certutil -verify -urlfetch` op een nieuw uitgegeven certificaat eindigt met `Leaf certificate revocation check passed`.
---
id: wsrv-adcs-root-ca-certificaat-vernieuwen
title: AD CS Root CA- en Issuing CA-certificaat veilig vernieuwen met of zonder nieuw sleutelpaar
category: windows-server
subcategory: Active Directory Certificate Services
description: Vernieuw een AD CS Root CA- of Issuing CA-certificaat gecontroleerd met behoud van sleutelpaar of met een nieuw sleutelpaar zonder ketenbreuk.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, AD CS, PKI, Certutil]
tags: [adcs, root ca, issuing ca, certificaat vernieuwen, sleutelpaar, capolicy.inf, pki, certutil, windows server]
wp: [P2-K1-W2, P2-K2-W2]
related: [windows-server-adcs-offline-root-ca-versus-subordinate-ca, windows-server-adcs-backup-restore-ca-database, wsrv-adcs-aia-cdp-http-publicatie, adcs-enterprise-ca-concept-installatie]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Certification Authority (CA) kan nooit een eindcertificaat uitgeven met een langere geldigheidsduur dan haar eigen CA-certificaat. Daarom moet een Issuing CA-certificaat ruim voor het verstrijken van de helft van zijn levensduur (vaak 2 tot 3 jaar voor de einddatum) worden vernieuwd, en een Offline Root CA-certificaat tijdig voordat het de Issuing CA gaat beperken.

Bij het vernieuwen van een CA-certificaat maak je een belangrijke keuze: hergebruik je het bestaande sleutelpaar (`ReuseKeys`) of genereer je een nieuw sleutelpaar? Hergebruik houdt dezelfde CRL-bestandsnamen en Subject Key Identifier intact, terwijl een nieuw sleutelpaar vereist is bij het verhogen van de sleutellengte (bijvoorbeeld van 2048 naar 4096 bit) of na een vermoedelijke sleutelcompromittering.

| Methode | Nieuw sleutelpaar | Gevolg voor CRL & AIA | Wanneer gebruiken |
| --- | --- | --- | --- |
| Hergebruik sleutelpaar (`ReuseKeys`) | Nee | Bestaande CRL blijft geldig voor oude en nieuwe certificaten | Standaard reguliere verlenging zonder cryptografische wijziging |
| Nieuw sleutelpaar | Ja | Nieuwe CRL met suffix `(1)` en nieuw AIA-bestand `(1)` | Hogere sleutellengte, nieuw hash-algoritme of sleutelrotatie |

Maak altijd eerst een volledige back-up van de CA-database en privésleutel voordat je het CA-certificaat vernieuwt.

## Stappenplan

Controleer eerst op de CA-server de huidige vervaldatum, sleutellengte en certificaathash, en maak een volledige CA-back-up.

```powershell safe
certutil -getreg CA\CACertHash
Get-ChildItem -Path Cert:\LocalMachine\My |
    Where-Object { $_.Subject -like "*Contoso*" } |
    Select-Object Subject, Thumbprint, NotBefore, NotAfter
```

Maak een back-up van de CA-database en sleutels (geef een sterk wachtwoord op om de privésleutel te versleutelen).

```powershell change admin
$backupPass = Read-Host -Prompt "Wachtwoord voor CA-back-up" -AsSecureString
New-Item -Path "C:\Backups\CA-PreRenewal" -ItemType Directory -Force | Out-Null
Backup-CARoleService -Path "C:\Backups\CA-PreRenewal" -Password $backupPass
```

Controleer of maak `C:\Windows\CAPolicy.inf` aan op de Offline Root CA voordat je vernieuwt, zodat de nieuwe geldigheidsduur en sleutellengte expliciet vastliggen.

```powershell change admin
$caPolicy = @'
[Version]
Signature="$Windows NT$"

[Certsrv_Server]
RenewalKeyLength=4096
RenewalValidityPeriod=Years
RenewalValidityPeriodUnits=20
LoadDefaultTemplates=0
'@
Set-Content -Path "C:\Windows\CAPolicy.inf" -Value $caPolicy -Encoding ASCII
```

Vernieuw daarna het CA-certificaat via `certutil -renewCert`. Gebruik `ReuseKeys` om het bestaande sleutelpaar te behouden, of laat `ReuseKeys` weg om een nieuw sleutelpaar te genereren. Op een Subordinate/Issuing CA genereert dit commando een `.req`-bestand dat je door de Offline Root CA laat ondertekenen.

```cmd admin
:: Met behoud van bestaand sleutelpaar:
certutil -renewCert ReuseKeys

:: Na herstart van de CA-service direct een nieuwe CRL publiceren:
net stop certsvc & net start certsvc
certutil -crl
```

Publiceer het vernieuwde Root CA-certificaat daarna in Active Directory (op een domeingekoppelde beheerserver) en kopieer het nieuwe `.crt`- en `.crl`-bestand naar de HTTP AIA/CDP-webserver.

```cmd admin
certutil -dspublish -f C:\Temp\Contoso-Root-CA(1).crt RootCA
certutil -dspublish -f C:\Temp\Contoso-Root-CA(1).crl
```

## Voorbeeld

Onderstaande uitvoer op `SRV-CA01.contoso.local` laat zien dat het vernieuwde CA-certificaat actief is en de CRL zonder fouten is gepubliceerd.

```text output
C:\> certutil -renewCert ReuseKeys
Stopping CertSvc...
CertSvc stopped.
Renewing CA certificate with existing keys...
Starting CertSvc...
CertSvc started.
CertUtil: -renewCert command completed successfully.

C:\> certutil -ca.cert C:\Temp\Contoso-Issuing-CA-nieuw.crt
CertUtil: -ca.cert command completed successfully.
```

## Veelvoorkomende fouten

- **Vergeten het nieuwe `.crt`-bestand op de HTTP AIA-locatie te plaatsen:** Bij een nieuw sleutelpaar krijgt het CA-certificaat een suffix `(1)` in de bestandsnaam. Als dit bestand ontbreekt op `http://pki.contoso.nl/CertEnroll/`, kunnen clients de nieuwe keten niet opbouwen.
- **`CAPolicy.inf` opgeslagen als UTF-16 met verkeerde extensie:** Zorg dat het bestand exact `C:\Windows\CAPolicy.inf` heet (niet `.inf.txt`) en in ASCII/ANSI is opgeslagen, anders negeert AD CS de instellingen.
- **Geldigheidsduur van Issuing CA overschrijdt Root CA:** Een Issuing CA-certificaat wordt automatisch afgekapt op de vervaldatum van het Root CA-certificaat. Vernieuw daarom eerst de Root CA als deze minder dan de gewenste looptijd van de Issuing CA over heeft.
- **Clients ontvangen het vernieuwde Root-certificaat niet direct:** Na `certutil -dspublish` verspreidt Active Directory het nieuwe Root-certificaat bij de volgende Group Policy-verversing (`gpupdate /force`).

## Controle achteraf

Controleer de vervaldatum van het nieuwe CA-certificaat en verifieer op een domeinclient dat het certificaat in Active Directory en de lokale Trusted Root-opslag staat.

```powershell safe
certutil -ca.cert C:\Temp\check-ca.crt
certutil -dump C:\Temp\check-ca.crt | Select-String -Pattern "NotBefore|NotAfter|Serial Number"
Get-Service -Name certsvc | Select-Object Name, Status
```

Controleer dat `NotAfter` de nieuwe einddatum weergeeft, de service `certsvc` actief is en nieuw aangevraagde testcertificaten succesvol valideren met `certutil -verify -urlfetch`.
---
id: wsrv-ad-kerberos-constrained-delegation-rbcd
title: Kerberos Constrained Delegation (KCD) versus Resource-Based Constrained Delegation (RBCD)
category: windows-server
subcategory: Active Directory
description: Vergelijk klassieke Kerberos Constrained Delegation (KCD) met Resource-Based Constrained Delegation (RBCD) en configureer veilige delegatie met PowerShell.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Active Directory, Kerberos]
tags: [kerberos, kcd, rbcd, delegation, constrained delegation, active directory, security, spn, powershell, windows server]
wp: [P2-K1-W1, P2-K2-W2]
related: [ad-kerberos-spn-setspn-delegation-beheer, wsrv-adfs-wap-web-application-proxy, wsrv-adcs-ces-cep-web-enrollment]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een web- of applicatieserver (frontend) namens een ingelogde gebruiker toegang nodig heeft tot een achterliggende fileserver of SQL-server (backend), treedt het Kerberos double-hop probleem op. Kerberos Delegation lost dit op door de frontend-server toe te staan een Kerberos-serviceticket namens de gebruiker op te vragen bij de domeincontroller.

Onbeperkte delegatie (Unconstrained Delegation) is een groot beveiligingsrisico omdat een gecompromitteerde frontend-server de TGT van elke aanmeldende gebruiker kan hergebruiken. Gebruik daarom uitsluitend Kerberos Constrained Delegation (KCD) of de modernere Resource-Based Constrained Delegation (RBCD). Het kernverschil zit in wie de delegatie beheert: bij KCD stelt een Domain Admin op het *frontend-account* in naar welke SPN's het mag delegeren; bij RBCD stelt de eigenaar van het *backend-object* in welke frontend-accounts naar deze backend mogen delegeren.

| Kenmerk | Klassieke KCD | Resource-Based Constrained Delegation (RBCD) |
| --- | --- | --- |
| Geconfigureerd op | Frontend-account (`msDS-AllowedToDelegateTo`) | Backend-object (`msDS-AllowedToActOnBehalfOfOtherIdentity`) |
| Vereiste rechten | Domain Admin (of `SeEnableDelegationPrivilege`) | Schrijfrechten op het backend-computeraccount |
| Werkt over domein-/forestgrenzen | Nee (alleen binnen zelfde domein) | Ja (over domeinen en trusts heen) |
| Vereist SPN op frontend-account | Ja | Nee |
| Ondersteunt Protocol Transition | Optioneel (`TrustedToAuthForDelegation`) | Automatisch (mits gebruiker niet in Protected Users) |

Kies RBCD voor moderne omgevingen en cross-domain scenario's, maar bewaak schrijfrechten op computerobjecten streng: een aanvaller met schrijfrechten op een serverobject kan via RBCD een eigen account delegatierechten op die server geven.

## Stappenplan

Controleer eerst welke computer- en gebruikersaccounts in het domein momenteel enige vorm van Kerberos-delegatie hebben ingeschakeld.

```powershell safe
Import-Module ActiveDirectory

# Onbeperkte delegatie opsporen (domeincontrollers uitgezonderd)
Get-ADComputer -Filter { TrustedForDelegation -eq $true -and PrimaryGroupID -ne 516 } |
    Select-Object Name, DNSHostName, TrustedForDelegation

# Bestaande KCD- en RBCD-configuraties tonen
Get-ADComputer -Filter * -Properties msDS-AllowedToDelegateTo, PrincipalsAllowedToDelegateToAccount |
    Where-Object { $_.'msDS-AllowedToDelegateTo' -or $_.PrincipalsAllowedToDelegateToAccount } |
    Select-Object Name, msDS-AllowedToDelegateTo, PrincipalsAllowedToDelegateToAccount
```

Configureer klassieke KCD (alleen Kerberos, zonder Protocol Transition) zodat frontend `SRV-WEB01` namens gebruikers SMB-toegang (`cifs`) mag vragen op `SRV-FS01`.

```powershell change admin
Set-ADComputer -Identity "SRV-WEB01" `
    -Add @{ 'msDS-AllowedToDelegateTo' = 'cifs/SRV-FS01.contoso.local', 'cifs/SRV-FS01' }
```

Configureer als modern alternatief RBCD op de backend-server `SRV-FS01`, zodat `SRV-WEB01` mag delegeren naar alle services op `SRV-FS01`.

```powershell change admin
$frontend = Get-ADComputer -Identity "SRV-WEB01"
Set-ADComputer -Identity "SRV-FS01" -PrincipalsAllowedToDelegateToAccount $frontend
```

Bescherm gevoelige beheeraccounts tegen elke vorm van Kerberos-delegatie door ze op te nemen in de groep `Protected Users` of de vlag `AccountNotDelegated` in te schakelen.

```powershell change admin
Set-ADUser -Identity "adm-beheerder" -AccountNotDelegated $true
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01.contoso.local` laat het resultaat zien na het instellen van RBCD op `SRV-FS01` en het controleren van de eigenschappen.

```text output
PS C:\> Get-ADComputer -Identity "SRV-FS01" -Properties PrincipalsAllowedToDelegateToAccount | Select-Object Name, PrincipalsAllowedToDelegateToAccount

Name     PrincipalsAllowedToDelegateToAccount
----     ------------------------------------
SRV-FS01 {CN=SRV-WEB01,OU=Servers,DC=contoso,DC=local}

PS C:\> Get-ADUser -Identity "adm-beheerder" -Properties AccountNotDelegated | Select-Object SamAccountName, AccountNotDelegated

SamAccountName AccountNotDelegated
-------------- -------------------
adm-beheerder                 True
```

## Veelvoorkomende fouten

- **Vergeten van de SPN op de backend-server:** Zowel KCD als RBCD vereisen dat de gevraagde SPN (zoals `cifs/SRV-FS01.contoso.local` of `MSSQLSvc/...`) uniek en correct geregistreerd staat op het backend-serviceaccount. Controleer dit met `setspn -L`.
- **RBCD werkt niet door verouderde Kerberos-tickets:** Na het instellen van RBCD kan de frontend-server nog oude tickets in de cache hebben. Leeg op de frontend-server de systeem-ticketcache met `klist -li 0x3e7 purge`.
- **Onbedoelde Protocol Transition toestaan:** Schakel `TrustedToAuthForDelegation` (Any Authentication Protocol) alleen in als de frontend niet-Kerberos authenticatie (zoals NTLM of forms) gebruikt, omdat het account anders voor bijna elke niet-beschermde gebruiker een ticket kan aanvragen.
- **Onbeperkte delegatie laten staan:** Oude applicatieservers met `TrustedForDelegation = True` vormen een direct lateral-movement risico. Migreer ze altijd naar KCD of RBCD.

## Controle achteraf

Verifieer op een domeincontroller dat alleen de beoogde delegatieregels actief zijn en dat beheeraccounts beschermd zijn.

```powershell safe
Get-ADComputer -Identity "SRV-FS01" -Properties PrincipalsAllowedToDelegateToAccount |
    Select-Object Name, PrincipalsAllowedToDelegateToAccount

Get-ADGroupMember -Identity "Protected Users" | Select-Object SamAccountName, ObjectClass
```

Controleer dat het frontend-computerobject correct staat vermeld onder `PrincipalsAllowedToDelegateToAccount` en test de double-hop verbinding met een regulier testaccount (geen `Protected Users`-lid).
---
id: wsrv-ad-smartcard-logon-whfb-pki
title: Smartcard-aanmelding en Windows Hello for Business Certificate Trust in Active Directory
category: windows-server
subcategory: Active Directory
description: Begrijp en controleer de PKI- en Active Directory-vereisten voor smartcard-aanmelding en Windows Hello for Business Certificate Trust.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Active Directory, AD CS, PKI, Windows Hello for Business]
tags: [smartcard, whfb, windows hello for business, certificate trust, pkinit, ntauth, kerberos, adcs, windows server]
wp: [P2-K1-W1, P2-K2-W2]
related: [adcs-enterprise-ca-concept-installatie, adcs-certificaatsjablonen-autoenrollment, wsrv-adcs-aia-cdp-http-publicatie, wsrv-ad-kerberos-constrained-delegation-rbcd]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wachtwoordloze en sterke multifactor-authenticatie in Active Directory steunt op PKINIT (Public Key Cryptography for Initial Authentication in Kerberos). Zowel fysieke smartcards (inclusief FIDO2/PIV-tokens zoals YubiKey) als Windows Hello for Business (WHfB) met Certificate Trust gebruiken een gebruikerscertificaat om via PKINIT een Kerberos Ticket Granting Ticket (TGT) bij de domeincontroller op te halen.

Voor een werkende PKINIT-aanmelding moeten drie onderdelen kloppen: de domeincontrollers moeten beschikken over een geldig Kerberos Authentication-certificaat (met `KDC Authentication` EKU), de uitgevende CA moet gepubliceerd zijn in de Active Directory-container `NTAuthCertificates`, en het gebruikerscertificaat moet een geldige `Smart Card Logon` EKU en sterke certificaatkoppeling (Strong Certificate Mapping via de gebruiker-SID) bevatten.

| Vereiste | Locatie | Controlepunt |
| --- | --- | --- |
| Domain Controller-certificaat | `Cert:\LocalMachine\My` op elke DC | Sjabloon `Kerberos Authentication` met EKU `1.3.6.1.5.2.3.5` |
| NTAuth-vertrouwen | AD Configuration Partition (`NTAuthCertificates`) | Issuing CA moet aanwezig zijn via `certutil -enterprise -viewstore NTAuth` |
| Gebruikerscertificaat | Smartcard of TPM/WHfB-container | EKU `Smart Card Logon` (`1.3.6.1.4.1.311.20.2.2`) + geldige CRL |
| Strong Certificate Mapping | Certificaatextensie `1.3.6.1.4.1.311.25.2` | Bevat de exacte Active Directory ObjectSID van de gebruiker |

Sinds de aanscherping van KB5014754 (Strong Certificate Binding Enforcement) vereist Windows Server dat gebruikerscertificaten sterk gekoppeld zijn aan het AD-account via de SID-extensie of expliciete `altSecurityIdentities`-mapping.

## Stappenplan

Controleer eerst op een domeincontroller (`SRV-DC01`) of elke DC een geldig Kerberos Authentication-certificaat heeft en of de Issuing CA in `NTAuthCertificates` staat.

```powershell safe
# Controleren op KDC Authentication EKU (1.3.6.1.5.2.3.5) op de lokale DC
Get-ChildItem -Path Cert:\LocalMachine\My | Where-Object {
    $_.EnhancedKeyUsageList.ObjectId -contains "1.3.6.1.5.2.3.5"
} | Select-Object Subject, Thumbprint, NotAfter

# NTAuth-store in Active Directory bekijken
certutil -enterprise -viewstore NTAuth
```

Als de Issuing CA ontbreekt in de `NTAuthCertificates`-container, publiceer het CA-certificaat dan in Active Directory.

```cmd admin
certutil -dspublish -f C:\Temp\Contoso-Issuing-CA.crt NTAuthCA
```

Verplicht smartcard-aanmelding voor een specifiek test- of beheeraccount nadat je hebt bevestigd dat het account een geldig smartcard- of WHfB-certificaat bezit.

```powershell change admin
Import-Module ActiveDirectory
Set-ADUser -Identity "jan.devries" -SmartcardLogonRequired $true
```

Controleer op een Windows-werkstation de status van de smartcard of Windows Hello for Business-registratie.

```cmd safe
:: Voor Windows Hello for Business status (Hybrid / Entra Joined)
dsregcmd /status

:: Voor fysieke smartcard en certificaatketen-validatie
certutil -scinfo
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01.contoso.local` bevestigt dat het Kerberos Authentication-certificaat aanwezig is en dat `SmartcardLogonRequired` is ingeschakeld voor het testaccount.

```text output
PS C:\> Get-ChildItem -Path Cert:\LocalMachine\My | Where-Object { $_.EnhancedKeyUsageList.ObjectId -contains "1.3.6.1.5.2.3.5" } | Select-Object Subject, NotAfter

Subject                        NotAfter
-------                        --------
CN=SRV-DC01.contoso.local      12-11-2027 09:15:22

PS C:\> Get-ADUser -Identity "jan.devries" -Properties SmartcardLogonRequired | Select-Object SamAccountName, SmartcardLogonRequired

SamAccountName SmartcardLogonRequired
-------------- ----------------------
jan.devries                      True
```

## Veelvoorkomende fouten

- **KDC-fout 39 of 41 door ontbrekende Strong Certificate Mapping:** Wanneer een verouderd certificaatsjabloon of externe CA geen SID-extensie (`szOID_NTDS_CA_SECURITY_EXT`) in het gebruikerscertificaat opneemt, weigert de DC de aanmelding onder Full Enforcement. Gebruik een actueel AD CS-sjabloon of vul `altSecurityIdentities` met een sterke mapping (`X509:<I>...<SR>...`).
- **Issuing CA ontbreekt in `NTAuthCertificates`:** Zelfs als het Root CA-certificaat wordt vertrouwd, weigert Windows smartcard- en WHfB-aanmeldingen met de melding dat het certificaat niet vertrouwd is voor authenticatie zolang de Issuing CA niet in `NTAuth` staat.
- **CRL niet bereikbaar vanaf de domeincontroller:** Tijdens PKINIT controleert de domeincontroller zelf de intrekkingsstatus van het gebruikerscertificaat. Als de DC geen toegang heeft tot de HTTP CDP-URL, faalt de aanmelding.
- **Wachtwoord van `SmartcardLogonRequired`-accounts nooit geroteerd:** Zodra je `SmartcardLogonRequired` inschakelt, genereert AD automatisch een lang willekeurig wachtwoord. Schakel deze optie nooit in voordat de gebruiker succesvol met certificaat heeft kunnen inloggen.

## Controle achteraf

Controleer op de domeincontroller het System-eventlog op KDC-fouten (zoals Event ID 19, 21, 39 of 41) na een testaanmelding met smartcard of Windows Hello for Business.

```powershell safe
Get-WinEvent -FilterHashtable @{
    LogName      = 'System'
    ProviderName = 'Microsoft-Windows-Kerberos-Key-Distribution-Center'
    StartTime    = (Get-Date).AddHours(-1)
} -ErrorAction SilentlyContinue | Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Controleer dat er geen KDC-waarschuwingen of -fouten over certificaatkoppeling of intrekkingsvalidatie verschijnen en dat `klist` op het werkstation een geldig Kerberos TGT toont.
---
id: wsrv-ad-radius-wifi-machine-certificaten
title: Machinecertificaten uitrollen via AD CS en GPO voor 802.1X Wi-Fi en bekabeld netwerk
category: windows-server
subcategory: Netwerk en Authenticatie
description: Rol machinecertificaten automatisch uit met AD CS en Group Policy voor veilige EAP-TLS authenticatie op 802.1X Wi-Fi en bekabelde netwerken.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, AD CS, Group Policy, 802.1X, NPS]
tags: [802.1x, radius, wifi, eap-tls, machinecertificaten, autoenrollment, gpo, adcs, nps, windows server]
wp: [B1-K2-W1, P2-K1-W1]
related: [adcs-certificaatsjablonen-autoenrollment, windows-server-nps-8021x-radius-policies, wsrv-adcs-aia-cdp-http-publicatie, wsrv-adcs-ndes-scep-intune-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerktoegang op basis van gedeelde Wi-Fi-wachtwoorden (WPA2/WPA3-PSK) of onbeveiligde netwerkpoorten biedt onvoldoende controle in een bedrijfsomgeving. Met 802.1X en EAP-TLS (certificaatgebaseerde authenticatie) identificeert elke domeincomputer zich automatisch met een eigen machinecertificaat bij de Network Policy Server (NPS/RADIUS) voordat netwerkverkeer wordt toegelaten.

Omdat machinecertificaten al beschikbaar zijn vóórdat een gebruiker inlogt, werkt het aanmeldscherm van Windows, Group Policy-verwerking en directe toegang tot domeincontrollers ook over Wi-Fi en beveiligde switchpoorten. Door het certificaatsjabloon via Active Directory Certificate Services (AD CS) te publiceren en auto-enrollment via Group Policy in te schakelen, ontvangen alle domeinwerkstations hun certificaat volledig automatisch en wordt het tijdig vernieuwd.

| Onderdeel | Configuratie | Doel |
| --- | --- | --- |
| AD CS-certificaatsjabloon | Duplicaat van `Workstation Authentication` (EKU `Client Authentication`) | Geeft machinecertificaat uit aan `Domain Computers` |
| Auto-Enrollment GPO | Computer Configuration > Public Key Policies > Certificate Services Client | Zorgt voor automatische aanvraag en vernieuwing |
| Wired / Wireless GPO | `Wired AutoConfig` (`dot3svc`) en `WLAN AutoConfig` (`WlanSvc`) | Configureert 802.1X EAP-TLS profiel op clients |
| NPS (RADIUS) | Connection Request Policy + Network Policy met EAP-TLS | Valideert machinecertificaat tegen AD en Issuing CA |

Zorg dat de NPS-server zelf ook een geldig servercertificaat heeft (uitgegeven door dezelfde PKI) zodat clients de identiteit van de RADIUS-server kunnen verifiëren en geen certificaatwaarschuwing krijgen.

## Stappenplan

Controleer eerst op de Issuing CA (`SRV-CA01`) welke certificaatsjablonen zijn gepubliceerd en of het gedupliceerde machine-sjabloon (`Contoso-8021X-Machine`) al actief is.

```powershell safe
Get-CATemplate | Select-Object Name, Oid
```

Publiceer het sjabloon `Contoso-8021X-Machine` (vooraf aangemaakt in `certtmpl.msc` met `Read`, `Enroll` en `Autoenroll` voor `Domain Computers`) op de Issuing CA.

```powershell change admin
Add-CATemplate -Name "Contoso-8021X-Machine" -Force
```

Maak een nieuwe GPO aan op een domeincontroller (`SRV-DC01`) en koppel deze aan de OU met werkstations. Stel daarna in GPMC onder `Computer Configuration > Policies > Windows Settings > Security Settings > Public Key Policies > Certificate Services Client - Auto-Enrollment` het model in op `Enabled` met beide selectievakjes aangevinkt, en voeg onder `Wireless Network (IEEE 802.11) Policies` of `Wired Network (IEEE 802.3) Policies` het EAP-TLS profiel toe.

```powershell change admin
Import-Module GroupPolicy
New-GPO -Name "Werkstations-8021X-AutoEnrollment" -Comment "Auto-enrollment en 802.1X EAP-TLS profiel"
New-GPLink -Name "Werkstations-8021X-AutoEnrollment" -Target "OU=Werkstations,DC=contoso,DC=local"
```

Forceer op een testwerkstation het bijwerken van Group Policy en trigger direct de automatische certificaataanvraag.

```cmd admin
gpupdate /force
certutil -pulse
```

## Voorbeeld

Onderstaande uitvoer op een domeinwerkstation (`WKS-014.contoso.local`) toont het automatisch uitgerolde machinecertificaat en de status van de 802.1X-services.

```text output
PS C:\> Get-ChildItem -Path Cert:\LocalMachine\My | Where-Object { $_.EnhancedKeyUsageList.ObjectId -contains "1.3.6.1.5.5.7.3.2" } | Select-Object Subject, Issuer, NotAfter

Subject                    Issuer                NotAfter
-------                    ------                --------
CN=WKS-014.contoso.local   CN=Contoso-Issuing-CA 9-12-2027 15:40:11

PS C:\> Get-Service -Name dot3svc, WlanSvc | Select-Object Name, Status, StartType

Name    Status  StartType
----    ------  ---------
dot3svc Running Automatic
WlanSvc Running Automatic
```

## Veelvoorkomende fouten

- **Wired AutoConfig-service (`dot3svc`) staat op Handmatig:** Voor bekabelde 802.1X moet `dot3svc` via de GPO op `Automatic` en `Started` worden ingesteld; anders start de client geen 802.1X-authenticatie op de netwerkpoort.
- **Ontbrekende `Autoenroll`-machtiging op het sjabloon:** Als `Domain Computers` alleen `Read` en `Enroll` heeft maar geen `Autoenroll`, wordt het certificaat niet automatisch door `certutil -pulse` aangevraagd.
- **NPS weigert certificaat door ontbrekende SID-extensie of CRL-fout:** Controleer op de NPS-server het Security-eventlog (Event ID 6273) voor de exacte reden. Vaak kan de NPS-server de CRL niet ophalen of ontbreekt het NPS-servercertificaat in de vertrouwde lijst van het EAP-profiel.
- **Verkeerde Subject Name-instelling op het sjabloon:** Voor machinecertificaten moet in het sjabloon `Build from this Active Directory information` met `DNS name` (in Subject Alternative Name) staan, zodat NPS het computerobject probleemloos kan koppelen.

## Controle achteraf

Controleer op het werkstation of het machinecertificaat aanwezig is met EKU `Client Authentication` (`1.3.6.1.5.5.7.3.2`) en of het 802.1X-profiel actief is.

```powershell safe
Get-ChildItem -Path Cert:\LocalMachine\My |
    Select-Object Subject, NotAfter, @{Name='EKU';Expression={($_.EnhancedKeyUsageList.FriendlyName) -join ', '}}

netsh wlan show profiles
netsh lan show profiles
```

Controleer dat het machinecertificaat de juiste `Subject` (`CN=<FQDN>`) en `Client Authentication` EKU bevat, en verifieer op de NPS-server in Event Viewer (`Security`, Event ID 6272) dat de machine succesvol toegang heeft gekregen.
