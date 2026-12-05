---
id: ontwerp-certificaatbeheer-interne-externe-pki
title: Certificaatbeheer en PKI-ontwerp voor interne en externe diensten
category: ontwerp
subcategory: Beveiliging en Cryptografie
description: Ontwerp een betrouwbare certificaatarchitectuur met een interne Two-Tier PKI voor bedrijfsapparaten en geautomatiseerde publieke certificaten voor externe diensten.
kind: reference
platform: Windows Server 2022/2025, Linux
difficulty: gevorderd
tech: [AD CS, PKI, ACME, X.509, TLS]
tags: [pki, certificaatbeheer, adcs, root-ca, issuing-ca, acme, lets-encrypt, tls, ssl, x509, crl, ocsp, ontwerp]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [ontwerp-endpoint-encryptie-sleutelbeheer, technische-risicoanalyse, monitoring-alerting-ontwerp, runbook-standaardprocedure-sop-sjabloon]
status: general
errorcodes: []
source: Microsoft AD CS Design Guide | https://learn.microsoft.com/en-us/windows-server/networking/core-network-guide/cncg/server-certs/server-certificate-deployment | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp wanneer je versleuteling (TLS), authenticatie (802.1X, VPN, smartcards) of interne webdiensten beheersbaar wilt inrichten zonder zelfondertekende certificaten en onverwachte storingen door verlopen certificaten.

## Architectuurkeuzes: interne versus externe PKI

Scheid interne en externe certificaten strikt. Interne systemen binnen het domein vertrouwen een eigen **Two-Tier PKI** (offline Root CA en online Issuing CA), terwijl publieke webportalen en API's certificaten gebruiken van een publieke CA met automatische vernieuwing via ACME.

| Component | Toepassing | Levensduur | Uitgifte en vernieuwing | Trust-distributie |
|---|---|---|---|---|
| Offline Standalone Root CA | Ondertekent alleen Issuing CA-certificaten | 10-20 jaar | Handmatig, server staat uitgeschakeld | GPO / MDM naar Trusted Root Store |
| Online Enterprise Issuing CA | Interne servers, LDAPS, 802.1X, VPN-clients | 1-2 jaar (leaf) | Auto-enrollment via AD CS / NDES / SCEP | Vertrouwd via Root CA-keten |
| Publieke CA (ACME) | Externe websites, reverse proxy, mail (SMTP) | 47-90 dagen | Volledig geautomatiseerd (HTTP-01 / DNS-01) | Standaard in OS en browser |
| CRL / OCSP Responder | Intrekkingsstatus van interne certificaten | CRL 1-7 dagen | Automatische publicatie naar HTTP-server | AIA- en CDP-URL in certificaat |

> [!VERIFIEER] Publieke CA's verkorten maximale TLS-geldigheidstermijnen stapsgewijs richting 47 dagen (CA/Browser Forum). Controleer voor uitrol de actuele maximale looptijd en ACME-ondersteuning van je firewall, loadbalancer of reverse proxy.

## Basisontwerp en configuratiesjabloon

Leg naamgevingsconventies, sleutellengtes en AIA/CDP-paden vast voordat je de eerste CA installeert. Gebruik minimaal `RSA 4096` of `ECDSA P-384` voor de Root CA en `RSA 2048/3072` of `ECDSA P-256` voor eindcertificaten, altijd met `SHA-256` of hoger.

```text safe
# PKI-ontwerpblad - Contoso B.V. (contoso.local / contoso.nl)
Root CA:       CONTOSO-ROOT-CA (Standalone, offline, niet domeinlid, 20 jaar)
Issuing CA:    SRV-CA01.contoso.local (Enterprise, domeinlid, 5 jaar)
CDP HTTP URL:  http://pki.contoso.local/CertData/CONTOSO-ROOT-CA.crl
AIA HTTP URL:  http://pki.contoso.local/CertData/CONTOSO-ROOT-CA.crt
Externe TLS:   ACME DNS-01 via reverse proxy (SRV-PROXY01) met certbot/acme.sh
Monitoring:    Waarschuwing bij 30 dagen resterend, kritiek bij 14 dagen
```

Publiceer voor de interne Issuing CA een overzichtelijk sjabloon met korte geldigheid en automatische inschrijving via Group Policy:

```powershell change admin
# Voorbeeld: controleer geconfigureerde CDP/AIA-locaties en publiceer nieuwe CRL op SRV-CA01
certutil -getreg CA\CRLPublicationURLs
certutil -getreg CA\CACertPublicationURLs
certutil -crl
```

Voor externe diensten op Linux configureer je automatische vernieuwing via ACME met DNS-01 zodat ook interne hostnamen onder een publiek domein (zoals `portal.contoso.nl`) veilig een geldig certificaat krijgen zonder poort 80 open te zetten:

```bash change admin
# Vraag een extern TLS-certificaat aan en test automatische vernieuwing
certbot certonly --dns-rfc2136 --dns-rfc2136-credentials /etc/letsencrypt/dns.ini -d portal.contoso.nl
certbot renew --dry-run
```

## Voorbeeld

Controle van een intern certificaat op `SRV-WEB01.contoso.local` (`10.20.10.25`) en de ketenvalidatie tegen de interne CDP-locatie:

```text output
PS C:\> certutil -verify -urlfetch C:\Temp\srv-web01.cer
Issuer:
    CN=CONTOSO-ISSUING-CA
    DC=contoso
    DC=local
Subject:
    CN=srv-web01.contoso.local
NotBefore: 01-12-2026 09:00
NotAfter:  01-12-2027 09:00
----------------  Certificate CDP  ----------------
  Verified "Base CRL (14)" Time: 0
    [0.0] http://pki.contoso.local/CertData/CONTOSO-ISSUING-CA.crl
Leaf certificate revocation check passed
CertUtil: -verify command completed successfully.
```

## Veelvoorkomende fouten

- **Online Root CA in het domein plaatsen**: als de Root CA gecompromitteerd raakt, moet de volledige vertrouwensketen op alle apparaten worden vervangen. Houd de Root CA altijd offline.
- **Alleen LDAP gebruiken voor CDP/AIA**: niet-domeinapparaten (Linux, macOS, switches) kunnen geen LDAP-paden uitlezen, waardoor intrekkingscontroles vertragen of falen. Gebruik altijd een bereikbare HTTP-URL zonder HTTPS-lus.
- **Handmatig vernieuwen van externe certificaten**: leidt onvermijdelijk tot storingen door verlopen TLS-certificaten; automatiseer uitrol met ACME en test de herlaad-hook van de webserver.
- **Wildcard-certificaten breed hergebruiken**: lekt een privésleutel van één testserver, dan zijn alle subdomeinen kwetsbaar. Gebruik per dienst een eigen certificaat met specifieke SAN-vermeldingen.

## Controle achteraf

Verifieer dat clients de keten zonder waarschuwing vertrouwen en dat vervaldatums actief worden gemonitord:

```powershell safe
# Controleer certificaten op SRV-WEB01 die binnen 30 dagen verlopen
Get-ChildItem Cert:\LocalMachine\My |
  Where-Object { $_.NotAfter -lt (Get-Date).AddDays(30) } |
  Select-Object Subject, Thumbprint, NotAfter
```
---
id: ontwerp-endpoint-encryptie-sleutelbeheer
title: Endpoint-encryptie en centraal sleutelbeheer ontwerpen
category: ontwerp
subcategory: Beveiliging en Cryptografie
description: Ontwerp schijfversleuteling en veilig herstelsleutelbeheer voor Windows-, Linux- en macOS-werkplekken met TPM 2.0 en centraal beheer.
kind: reference
platform: Windows 11, Linux, macOS
difficulty: gemiddeld
tech: [BitLocker, LUKS2, FileVault, TPM 2.0, Intune]
tags: [endpoint-encryptie, bitlocker, luks, filevault, tpm, sleutelbeheer, kms, escrow, herstelsleutel, avg, schijfversleuteling, ontwerp]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W1]
related: [ontwerp-certificaatbeheer-interne-externe-pki, avg-gdpr-privacy-voor-it-beheer, technische-risicoanalyse, backup-herstelprocedure]
status: general
errorcodes: []
source: Microsoft BitLocker Deployment Guide | https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp om laptops, werkstations en mobiele apparaten te beschermen tegen datalekken bij diefstal of verlies (AVG/GDPR-eis), terwijl beheerders via centraal sleutelbeheer (key escrow) toch toegang kunnen herstellen bij een hardwarestoring of vergeten pincode.

## Overzicht per platform en beleidskeuzes

Stem de versleutelingsmethode, het algoritme en de opslaglocatie van herstelsleutels (escrow) af op het besturingssysteem en je beheerplatform.

| Platform | Techniek | Aanbevolen algoritme | Sleutelbeveiliging | Centrale escrow-locatie |
|---|---|---|---|---|
| Windows 11 Pro/Enterprise | BitLocker | XTS-AES-256 | TPM 2.0 (eventueel + opstart-PIN) | Microsoft Entra ID / Intune of AD DS |
| Linux-werkplekken | LUKS2 (dm-crypt) | aes-xts-plain64 (512-bit key) | TPM 2.0 (Clevis/systemd-cryptenroll) + passphrase | Tang-server (NBDE) of Vault / MDM |
| macOS-werkplekken | FileVault 2 | XTS-AES-128 / AES-256 (Apple Silicon) | Secure Enclave + gebruikerswachtwoord | MDM (Intune / Jamf Personal Recovery Key) |
| Verwisselbare media (USB) | BitLocker To Go / blokkeren | XTS-AES-256 | Wachtwoord of geblokkeerde schrijftoegang | Beleid via Intune/GPO (bij voorkeur blokkeren) |

> [!VERIFIEER] Controleer of het gebruikte licentieniveau (zoals Windows Pro versus Enterprise en Microsoft Intune) stille BitLocker-activatie, sleutelrotatie en compliance-rapportage ondersteunt voor jouw omgeving.

## Ontwerprichtlijnen en configuratie

Hanteer vier vaste ontwerpprincipes:
1. **Escrow vóór encryptie**: start schijfversleuteling pas nadat de herstelsleutel aantoonbaar is opgeslagen in Entra ID, AD DS of de MDM-kluis.
2. **Alleen gebruikte ruimte bij nieuwe uitrol, volledige schijf bij bestaande devices**: voorkomt dat verwijderde oude bestanden onversleuteld op de schijf achterblijven.
3. **DMA-beveiliging en Secure Boot**: schakel UEFI Secure Boot en Kernel DMA Protection in om cold-boot- en Thunderbolt-aanvallen tegen te gaan.
4. **Automatische sleutelrotatie**: roteer een herstelsleutel direct nadat een servicedeskmedewerker deze heeft uitgelezen en gebruikt.

```text safe
# Beleidssjabloon Endpoint-encryptie - Contoso B.V.
OS-schijf Windows:     XTS-AES-256, TPM 2.0 verplicht, stille encryptie via MDM
Vaste dataschijven:    XTS-AES-256, automatisch ontgrendelen gekoppeld aan OS-schijf
USB-opslag:            Alleen-lezen tenzij BitLocker To Go actief
Escrow-doel:           Microsoft Entra ID (geen lokale printjes of losse Excel-bestanden)
Sleutelrotatie:        Automatisch binnen 24 uur na gebruik via Intune-beleid
Toegang servicedesk:   RBAC-rol met auditlogging bij elk opvragen van een herstelsleutel
```

Voor het afdwingen en controleren op een Windows-werkplek of testmachine (`WKS-042.contoso.local`) gebruik je:

```powershell change admin
# Schakel BitLocker in op C: met TPM 2.0, XTS-AES-256 en sla de herstelsleutel op
Enable-BitLocker -MountPoint "C:" -EncryptionMethod XtsAes256 -UsedSpaceOnly -TpmProtector
Add-BitLockerKeyProtector -MountPoint "C:" -RecoveryPasswordProtector
$KeyId = (Get-BitLockerVolume -MountPoint "C:").KeyProtector |
  Where-Object { $_.KeyProtectorType -eq "RecoveryPassword" } |
  Select-Object -ExpandProperty KeyProtectorId
BackupToAAD-BitLockerKeyProtector -MountPoint "C:" -KeyProtectorId $KeyId
```

Voor een Linux-werkstation met LUKS2 koppel je een TPM 2.0-sleutel naast het noodwachtwoord:

```bash change admin
# Koppel TPM 2.0 aan bestaand LUKS2-volume op /dev/nvme0n1p3
systemd-cryptenroll --tpm2-device=auto --tpm2-pcrs=0+7 /dev/nvme0n1p3
```

## Voorbeeld

Statuscontrole van een versleutelde werkplek `WKS-042.contoso.local` met TPM en gekoppelde herstelsleutel:

```text output
PS C:\> manage-bde -status C:
BitLocker Drive Encryption: Configuration Tool version 10.0.22621
Volume C: [OSDisk]
    Size:                 475.80 GB
    BitLocker Version:    2.0
    Conversion Status:    Fully Encrypted
    Percentage Encrypted: 100.0%
    Encryption Method:    XTS-AES 256
    Protection Status:    Protection On
    Lock Status:          Unlocked
    Key Protectors:
        TPM
        Numerical Password
```

## Veelvoorkomende fouten

- **Versleutelen zonder escrow-verificatie**: als een moederbord of TPM defect raakt zonder opgeslagen herstelsleutel, zijn alle lokale gegevens definitief verloren.
- **BIOS/UEFI-update uitvoeren zonder BitLocker tijdelijk te pauzeren**: een gewijzigde PCR-hash triggert onnodig het herstelscherm bij alle bijgewerkte laptops.
- **Herstelsleutels opslaan in gedeelde mappen of tickets**: ondermijnt toegangsbeheer en auditbaarheid; gebruik altijd RBAC-beveiligde opslag met logging.
- **Vergeten dat ook datapartities (D:) versleuteld moeten worden**: alleen `C:` versleutelen laat lokale back-ups of exports op een tweede partitie onbeschermd achter.

## Controle achteraf

Controleer centraal in Intune/Entra ID of alle apparaten compliant zijn én verifieer op een steekproefwerkplek of de sleutelbeveiliging actief is:

```powershell safe
Get-BitLockerVolume | Select-Object MountPoint, VolumeStatus, EncryptionMethod, ProtectionStatus,
  @{Name='Protectors';Expression={($_.KeyProtector.KeyProtectorType) -join ', '}}
```
---
id: ontwerp-guest-wifi-captive-portal-isolatie
title: Gast-wifi met captive portal en netwerkisolatie ontwerpen
category: ontwerp
subcategory: Netwerkarchitectuur
description: Ontwerp een gescheiden gast-wifi met VLAN-isolatie, client isolation, captive portal en strikte firewallregels zodat bezoekers nooit het interne bedrijfsnetwerk bereiken.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Wi-Fi, VLAN, Captive Portal, DHCP, Firewall]
tags: [guest-wifi, gastnetwerk, captive-portal, client-isolation, vlan, firewall, dmz, draadloos, wlan, bandwidth-limit, ontwerp, isolatie]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [vlan-subnetplan-vlsm, ip-adresplan-sjabloon, ontwerp-iot-ot-netwerkscheiding, avg-gdpr-privacy-voor-it-beheer]
status: general
errorcodes: []
source: Cisco Wireless Guest Access Design | https://www.cisco.com/c/en/us/td/docs/solutions/Enterprise/Mobility/emob73dg/emob73.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp wanneer bezoekers, leveranciers of cursisten tijdelijk internettoegang nodig hebben via wifi, zonder enig risico voor het interne bedrijfsnetwerk, interne DNS-namen of elkaars apparaten.

## Architectuurelementen en beveiligingslagen

Een veilig gastnetwerk steunt op verdediging in de diepte (defense in depth): scheiding op laag 2, laag 3 en applicatieniveau.

| Laag / Onderdeel | Ontwerpkeuze | Doel van de maatregel |
|---|---|---|
| SSID en versleuteling | Aparte SSID (`Contoso-Guest`), bij voorkeur OWE (Enhanced Open) | Versleutelt draadloos verkeer zonder gedeeld wachtwoord |
| VLAN en subnet | Eigen VLAN (`VLAN 90`, `10.90.0.0/22`), eindigend op de firewall | Geen directe L2/L3-route naar kantoor- of server-VLAN's |
| Client Isolation (L2) | AP Isolation + Private VLAN / switch-poortisolatie | Voorkomt dat gastapparaten elkaar scannen of aanvallen |
| Captive Portal | Acceptatie gebruiksvoorwaarden, sessietijd 8 uur | Juridische voorwaarden en basisbeheersing van toegang |
| DHCP en DNS | Firewall als DHCP-server (korte lease: 2 uur), externe DNS (`1.1.1.1` / `9.9.9.9`) | Voorkomt uitputting van de pool en lekt geen interne DNS-zones |
| Bandbreedte en QoS | Max. 15 Mbps down / 5 Mbps up per client, lage prioriteit | Voorkomt dat gasten zakelijke VoIP- of cloudverbindingen verzadigen |

> [!VERIFIEER] Niet alle oudere clientapparaten ondersteunen WPA3-OWE. Controleer of jouw access points een OWE Transition Mode bieden of dat een open SSID met captive portal vereist is.

## Firewallbeleid en configuratiesjabloon

Laat gastverkeer uitsluitend naar het internet gaan via een eigen NAT-regel (bij voorkeur een apart publiek IP-adres als je over meerdere publieke IP's beschikt) en blokkeer alle RFC1918-doeladressen expliciet voordat je uitgaand internet toestaat.

```text safe
# Firewall-beleidstabel VLAN 90 (GUEST-ZONE -> WAN)
Regel 1: Bron 10.90.0.0/22 -> Doel Firewall-Guest-IP (UDP 53, 67; TCP 80/443 Portal) -> ALLOW
Regel 2: Bron 10.90.0.0/22 -> Doel RFC1918 (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) -> DENY + LOG
Regel 3: Bron 10.90.0.0/22 -> Doel WAN (TCP 80, 443; UDP 443 QUIC; UDP 123 NTP)       -> ALLOW (NAT)
Regel 4: Bron 10.90.0.0/22 -> Doel WAN (TCP 25 SMTP uitgaand)                         -> DENY + LOG
Regel 5: Bron 10.90.0.0/22 -> Doel ANY                                                -> DENY + LOG
```

Voorbeeld van een switch- en firewallconfiguratie om gast-VLAN 90 naar de access points door te geven zonder dat gastverkeer lokaal op de distributieswitch wordt gerouteerd:

```text change
# Trunk naar Access Point (SW-ACC01) - VLAN 90 alleen op L2 richting FW-01
interface GigabitEthernet1/0/24
 description AP-LOBBY-01
 switchport mode trunk
 switchport trunk native vlan 10
 switchport trunk allowed vlan 10,20,90
 spanning-tree portfast trunk
```

```yaml change
# Voorbeeld profielinstellingen gast-WLAN (controller / cloud-beheer)
ssid: Contoso-Guest
vlan_id: 90
security: owe-transition
client_isolation: true
broadcast_multicast_filter: true
captive_portal:
  enabled: true
  session_timeout_minutes: 480
  walled_garden_hosts:
    - portal.contoso.nl
rate_limit:
  download_mbps: 15
  upload_mbps: 5
```

## Voorbeeld

Verificatietest vanaf een gastlaptop (`10.90.1.44`) die is verbonden met `Contoso-Guest`, gericht op een interne server (`10.20.10.5`), een tweede gastapparaat (`10.90.1.45`) en een externe website:

```text output
# Test 1: Interne server SRV-01 (10.20.10.5) moet geblokkeerd zijn
$ ping -c 2 10.20.10.5
PING 10.20.10.5 (10.20.10.5): 56 data bytes
--- 10.20.10.5 ping statistics ---
2 packets transmitted, 0 packets received, 100.0% packet loss

# Test 2: Ander gastapparaat (10.90.1.45) moet geblokkeerd zijn (Client Isolation)
$ ping -c 2 10.90.1.45
2 packets transmitted, 0 packets received, 100.0% packet loss

# Test 3: HTTPS naar internet na akkoord op captive portal
$ curl -I -s https://example.com | head -n 1
HTTP/2 200
```

## Veelvoorkomende fouten

- **Vergeten een expliciete DENY op RFC1918 te plaatsen**: een brede regel "GUEST naar ANY toestaan" geeft gasten direct toegang tot het management-VLAN en interne servers.
- **Te lange DHCP-leasetijd instellen**: bij een conferentie of druk bezoekuur met een 8-daagse lease raakt een `/24`-subnet binnen enkele uren vol; kies een `/22` met 1 tot 2 uur leasetijd.
- **Captive portal zonder geldig publiek TLS-certificaat**: moderne browsers weigeren de redirect of tonen beveiligingswaarschuwingen waardoor bezoekers niet kunnen inloggen.
- **Managementinterface van firewall of AP bereikbaar maken op VLAN 90**: schakel SSH, HTTPS-beheer en SNMP altijd uit op de gast-gatewayinterface.

## Controle achteraf

Voer een snelle poort- en bereikbaarheidstest uit vanaf een testdevice op `Contoso-Guest` en controleer de firewall-logs op geblokkeerde pogingen:

```bash safe
# Controleer vanaf een gastclient dat interne DNS en interne gateways onbereikbaar zijn
nslookup srv-01.contoso.local
nc -zv -w 2 10.90.0.1 22
nc -zv -w 2 10.20.10.5 443
```
---
id: ontwerp-iot-ot-netwerkscheiding
title: Netwerkscheiding voor IoT- en OT-apparatuur ontwerpen
category: ontwerp
subcategory: Netwerkarchitectuur
description: Scheid IoT-sensoren en industriële OT-systemen veilig van het kantoornetwerk met zones, conduits, 802.1X-authenticatie en strikte firewallregels volgens het Purdue-model.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [VLAN, 802.1X, Firewall, IEC 62443, Purdue-model]
tags: [iot, ot, netwerkscheiding, segmentatie, purdue-model, iec-62443, scada, plc, mab, 8021x, firewall, zones, conduits]
wp: [B1-K1-W2, P2-K1-W1, P2-K2-W2]
related: [vlan-subnetplan-vlsm, netwerkontwerp-3-tier-collapsed-core, ontwerp-guest-wifi-captive-portal-isolatie, technische-risicoanalyse]
status: general
errorcodes: []
source: NIST SP 800-82 Guide to OT Security | https://csrc.nist.gov/publications/detail/sp/800-82/rev-3/final | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp wanneer je gebouwenbeheersystemen (camera's, toegangscontrole, HVAC-sensoren) of industriële OT-apparatuur (PLC's, HMI's, SCADA) aansluit op het bedrijfsnetwerk. Deze apparaten zijn vaak lastig te patchen en mogen nooit direct vanuit kantoor- of internetzones bereikbaar zijn.

## Zonering volgens het Purdue-model en IEC 62443

Deel het netwerk op in functionele **zones** met gelijk veiligheidsniveau en sta verkeer tussen zones uitsluitend toe via gedefinieerde **conduits** (gecontroleerde firewallpaden met een industriële DMZ).

| Zone / Niveau | Voorbeeldapparatuur | VLAN / Subnet | Toegestane communicatie (Conduit) |
|---|---|---|---|
| Level 4-5 (Enterprise IT) | Werkplekken, ERP, e-mail | VLAN 20 (`10.20.20.0/24`) | Alleen richting IDMZ (rapportage / jump host) |
| Level 3.5 (Industrial DMZ) | Jump host, Historian-replica, patchserver | VLAN 55 (`10.20.55.0/24`) | Beheerde proxy tussen IT en OT; geen directe doorsteek |
| Level 3 (OT Operations) | SCADA-server, engineering workstation | VLAN 60 (`10.20.60.0/24`) | Beheer naar Level 1-2, push van data naar IDMZ |
| Level 1-2 (Control / PLC) | PLC's, HMI-panelen, lokale controllers | VLAN 61 (`10.20.61.0/24`) | Alleen SCADA/engineering op specifieke OT-poorten; geen internet |
| IoT-gebouwbeheer | IP-camera's, slimme sloten, klimaatsensoren | VLAN 70 (`10.20.70.0/24`) | Alleen NVR/controller en lokale NTP; standaard geen internet |

> [!VERIFIEER] Controleer vóór het blokkeren van poorten of leveranciersspecifieke OT-protocollen (zoals Modbus TCP 502, OPC UA 4840 of S7comm 102) diepe pakketinspectie op jouw firewall ondersteunen zonder de cyclustijd van PLC's te verstoren.

## Netwerktoegangscontrole en firewall-conduit

IoT- en OT-apparaten ondersteunen zelden volledige 802.1X met certificaten. Combineer daarom fysieke poortbeveiliging, **MAC Authentication Bypass (MAB)** met profilering (NAC) en statische VLAN-toewijzing, zodat een vreemde laptop op een camerapoort nooit toegang krijgt.

```text safe
# Conduit-matrix FW-OT-01 (Default-Deny tussen alle zones)
Conduit C1: VLAN 20 (IT Beheer) -> VLAN 55 (SRV-JUMP-OT 10.20.55.10)  TCP 443/3389 (MFA verplicht)
Conduit C2: VLAN 55 (SRV-JUMP-OT) -> VLAN 60 (SRV-SCADA01 10.20.60.10) TCP 3389/22 (alleen beheer)
Conduit C3: VLAN 60 (SRV-SCADA01) -> VLAN 61 (PLC-LINE01 10.20.61.20)  TCP 502 (Modbus) / 4840 (OPC UA)
Conduit C4: VLAN 70 (CAM-01..20)  -> VLAN 55 (SRV-NVR01 10.20.55.20)   TCP 554 (RTSP), UDP 123 (NTP)
Geblokkeerd: VLAN 60/61/70 -> WAN (geen directe internettoegang of cloud-tunnels)
```

Voorbeeld van een beveiligde switchpoort op `SW-OT-01` voor een IP-camera in VLAN 70 met port-security en expliciete blokkade op ongebruikte poorten:

```text change
# Switchpoort voor IP-camera CAM-04 in VLAN 70
interface GigabitEthernet1/0/12
 description CAM-04-MAGAZIJN
 switchport mode access
 switchport access vlan 70
 switchport port-security
 switchport port-security maximum 1
 switchport port-security mac-address sticky
 switchport port-security violation restrict
 spanning-tree portfast
 spanning-tree bpduguard enable
```

## Voorbeeld

Verificatie van de actieve sessies en geblokkeerde verbindingspogingen op de OT-firewall (`FW-OT-01`) na ingebruikname van de IDMZ:

```text output
[FW-OT-01] show firewall-audit zone-summary
SRC_ZONE      DST_ZONE      SRC_IP         DST_IP         PORT      ACTION  HIT_COUNT
IT-OFFICE     IDMZ          10.20.20.42    10.20.55.10    TCP/443   ALLOW   184
IDMZ          OT-OPS        10.20.55.10    10.20.60.10    TCP/3389  ALLOW   42
OT-OPS        OT-PLC        10.20.60.10    10.20.61.20    TCP/502   ALLOW   94120
IOT-CAM       IDMZ          10.20.70.14    10.20.55.20    TCP/554   ALLOW   12890
IT-OFFICE     OT-PLC        10.20.20.42    10.20.61.20    TCP/502   DENY    3
IOT-CAM       WAN           10.20.70.14    198.51.100.88  TCP/443   DENY    17
```

## Veelvoorkomende fouten

- **Directe routering tussen IT en OT zonder IDMZ**: als ransomware het kantoornetwerk treft, verspreidt deze zich direct naar de productievloer. Breek verbindingen altijd af in de Industrial DMZ.
- **Standaardwachtwoorden op camera's en PLC's laten staan**: netwerkscheiding vervangt geen basisverharding; wijzig standaardaccounts en schakel ongebruikte diensten (Telnet, HTTP, UPnP) uit.
- **Leveranciers permanente VPN-toegang tot het hele OT-VLAN geven**: gebruik tijdgebonden toegang via een jump host met MFA en sessie-opname.
- **Actieve vulnerability-scans draaien op gevoelige PLC's**: agressieve poortscans kunnen oude industriële controllers laten vastlopen; gebruik passieve netwerkmonitoring in OT-zones.

## Controle achteraf

Controleer met een gerichte toegankelijkheidstest vanaf een kantoorwerkplek dat de PLC- en IoT-zones niet rechtstreeks bereikbaar zijn en dat port-security actief is:

```powershell safe
# Test vanaf kantoorwerkplek (VLAN 20): directe toegang tot PLC moet mislukken, IDMZ jump host moet slagen
Test-NetConnection -ComputerName 10.20.61.20 -Port 502
Test-NetConnection -ComputerName 10.20.55.10 -Port 443
```
---
id: ontwerp-multi-site-wan-redundantie
title: Multi-site WAN-redundantie en failover ontwerpen
category: ontwerp
subcategory: Netwerkarchitectuur
description: Ontwerp redundante WAN-koppelingen tussen vestigingen met dual-ISP, IPsec of SD-WAN, dynamische routering en geautomatiseerde failover voor hoge beschikbaarheid.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [SD-WAN, IPsec VPN, BGP, Dual-ISP, HA]
tags: [wan, multi-site, redundantie, failover, dual-isp, sd-wan, ipsec, bgp, bfd, sla, beschikbaarheid, netwerkontwerp]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [high-availability-beschikbaarheid-sla-rekenen, netwerkontwerp-3-tier-collapsed-core, disaster-recovery-plan-bcp-sjabloon, monitoring-alerting-ontwerp]
status: general
errorcodes: []
source: Cisco SD-WAN Design Guide | https://www.cisco.com/c/en/us/td/docs/solutions/CVD/SDWAN/cisco-sdwan-design-guide.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp wanneer een organisatie meerdere vestigingen, magazijnen of datacenters koppelt en uitval van één internetlijn of router niet mag leiden tot stilstand van bedrijfskritische applicaties, VoIP of cloudtoegang.

## Ontwerpkeuzes voor WAN-redundantie

Echte redundantie elimineert elk Single Point of Failure (SPOF): niet alleen twee lijnen, maar bij voorkeur ook gescheiden aanbieders, fysieke invoerroutes (koper/glasvezel + 5G), dubbele edge-firewalls (HA) en automatische routering.

| Redundantieniveau | Componenten per locatie | Geschatte failover-tijd | Geschikt voor |
|---|---|---|---|
| Basis (Active/Standby) | 1 firewall, 1 glasvezel + 1 5G-router, statische SLA-probe | 10-30 seconden | Kleine nevenvestiging (minder dan 25 gebruikers) |
| Standaard (Dual-ISP SD-WAN) | 1 of 2 firewalls (HA), 2 onafhankelijke ISP's, IPsec/SD-WAN-tunnels | 1-5 seconden | Middelgrote vestiging met VoIP en SaaS |
| Hoog (Volledig redundant) | 2 firewalls in Active/Passive HA, 2 gescheiden glasvezelinvoeren, BGP + BFD | Minder dan 1 seconde | Hoofdkantoor, datacenter of 24/7-logistiek |

> [!VERIFIEER] Controleer bij twee verschillende ISP's of zij niet stiekem over dezelfde fysieke toegangsglasvezel (bijvoorbeeld dezelfde straatkast of wijkcentrale) lopen; vraag hiervoor een geografische routeverklaring of combineer glasvezel met een mobiele 5G-verbinding.

## Topologie, SLA-drempels en routeringssjabloon

Kies tussen **Hub-and-Spoke** (alle vestigingen verbinden met hoofdkantoor/datacenter voor centrale inspectie) en **Full-Mesh** (directe tunnels tussen vestigingen voor lage latency bij VoIP). Gebruik dynamische routering (BGP over IPsec of SD-WAN overlay) met BFD (Bidirectional Forwarding Detection) zodat storingen binnen seconden worden gedetecteerd.

```text safe
# Multi-site WAN-ontwerp - Contoso B.V.
Hoofdkantoor (HQ-AMS): FW-HQ-01/02 (HA), ISP-A Glasvezel 1 Gbps + ISP-B Glasvezel 500 Mbps
Vestiging (BR-RTM):    FW-RTM-01,        ISP-A Glasvezel 500 Mbps + ISP-C 5G Zakelijk 200 Mbps
Overlay-tunnels:       Tunnel-1 (ISP-A -> ISP-A, prioriteit 10), Tunnel-2 (ISP-C -> ISP-B, prioriteit 20)
SLA-drempel VoIP:      Latency maximaal 40 ms, jitter maximaal 10 ms, packet loss maximaal 0.5%
Routingprotocol:       eBGP over VTI-tunnels (AS 65100 HQ, AS 65101 RTM) met BFD-timers 300ms x 3
```

Voorbeeld van een BGP- en BFD-configuratie voor snelle failover over twee route-based IPsec-tunnels (`vti0` en `vti1`) op de vestigingsrouter `FW-RTM-01`:

```text change
# BGP met BFD en voorkeur voor primaire tunnel (vti0) op FW-RTM-01
router bgp 65101
 bgp router-id 10.255.0.2
 neighbor 169.254.10.1 remote-as 65100
 neighbor 169.254.10.1 description HQ-PRIMARY-ISP-A
 neighbor 169.254.10.1 fall-over bfd
 neighbor 169.254.20.1 remote-as 65100
 neighbor 169.254.20.1 description HQ-BACKUP-ISP-B
 neighbor 169.254.20.1 fall-over bfd
 address-family ipv4 unicast
  network 10.30.0.0/16
  neighbor 169.254.10.1 route-map PREFER-PRIMARY in
  neighbor 169.254.20.1 route-map PREFER-BACKUP in
```

## Voorbeeld

Output van een geplande failover-test op `FW-RTM-01` (`10.30.0.1`) waarbij de primaire glasvezellijn (`ISP-A`) wordt losgekoppeld en het verkeer automatisch overschakelt op `Tunnel-2` (`ISP-C` 5G):

```text output
[FW-RTM-01] show sdwan health-check status
PROBE          INTERFACE    STATUS   LATENCY   JITTER   LOSS    ACTIVE_PATH
HQ-TUNNEL-1    vti0 (ISP-A) DOWN     0.0 ms    0.0 ms   100.0%  no
HQ-TUNNEL-2    vti1 (ISP-C) UP       18.4 ms   2.1 ms   0.0%    yes

[FW-RTM-01] show ip route 10.20.0.0/16
B    10.20.0.0/16 [20/0] via 169.254.20.1, 00:00:14, vti1
Failover duration measured: 2.1 seconds (1 ping packet lost)
```

## Veelvoorkomende fouten

- **Asymmetrische routering tussen twee tunnels**: als uitgaand verkeer via ISP-A loopt en antwoordverkeer via ISP-B terugkomt, blokkeert een stateful firewall de sessies. Stem BGP `Local Preference` en `AS-Path Prepend` aan beide zijden op elkaar af.
- **Alleen link-status controleren op de WAN-poort**: als de modem online blijft maar de ISP-kern uitvalt, blijft de ethernetlink "UP". Gebruik altijd actieve SLA-probes of BFD tot voorbij de ISP.
- **Bandbreedte van de back-uplijn onderschatten**: als bij failover alle back-ups en updates over een 5G-lijn lopen, raakt het netwerk onbruikbaar. Beperk niet-kritisch verkeer op de back-upverbinding via QoS.
- **Nooit een live failover-test uitvoeren**: configuratiefouten in NAT, firewallregels of DNS-verwijzingen komen vaak pas aan het licht tijdens een echte storing als je niet periodiek test.

## Controle achteraf

Plan buiten kantooruren een gecontroleerde uitvalstest waarbij je één WAN-verbinding fysiek loskoppelt en continu de bereikbaarheid van een centrale server (`10.20.10.5`) meet:

```powershell safe
# Continue bereikbaarheidstest tijdens WAN-failover (draai op testclient in vestiging)
ping -t 10.20.10.5
```
