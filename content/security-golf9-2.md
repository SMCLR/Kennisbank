---
id: security-windows-event-id-4720-4728-4732-accountbeheer
title: Windows Security Event ID 4720, 4728 en 4732: account- en groepsbeheer bewaken
category: security
subcategory: Windows-security
description: Schakel geavanceerde Windows-auditing in en controleer het Security-logboek op nieuw aangemaakte accounts en wijzigingen in geprivilegieerde groepen via Event ID 4720, 4728 en 4732.
kind: procedure
platform: Windows Server
difficulty: gemiddeld
tech: [Windows, PowerShell]
tags: [event-id-4720, event-id-4728, event-id-4732, windows-security-log, auditpol, accountbeheer, groepslidmaatschap, privilege-escalation, monitoring, active-directory, siem, incident-response]
wp: [P2-K2-W2, B1-K2-W2]
related: [windows-security-event-ids-4624-4625, security-windows-ntlm-relay-mitigatie-epa-signing, windows-smb-signing-encryptie-ntlm-hardening]
status: practice
errorcodes: []
source: Microsoft Learn, OpenSSH en Trivy-documentatie | https://learn.microsoft.com/en-us/windows/security/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ongeautoriseerde accounts en onverwachte wijzigingen in beheerdersgroepen vormen een belangrijk signaal bij beveiligingsincidenten. Door het Windows Security-logboek gericht te bewaken op Event ID `4720`, `4728` en `4732` spoor je snel op wie een gebruiker heeft aangemaakt of extra rechten heeft toegekend. Dit ondersteunt aantoonbaar beheer en snelle incidentanalyse binnen Active Directory en op losse Windows-servers.

## Overzicht van Event ID's en auditbeleid

Windows legt account- en groepswijzigingen alleen vast als de juiste subcategorieën onder *Advanced Audit Policy Configuration* zijn ingeschakeld. Let op het verschil tussen lokale groepen op een member server en globale groepen op een Domain Controller.

| Event ID | Gebeurtenis | Audit-subcategorie | Waar loggen |
| --- | --- | --- | --- |
| `4720` | Gebruikersaccount aangemaakt | User Account Management | Domain Controller of lokale server |
| `4728` | Lid toegevoegd aan globale beveiligingsgroep (bijv. Domain Admins) | Security Group Management | Domain Controller |
| `4732` | Lid toegevoegd aan lokale beveiligingsgroep (bijv. Administrators) | Security Group Management | Member server, werkstation of DC |
| `4756` | Lid toegevoegd aan universele beveiligingsgroep (bijv. Enterprise Admins) | Security Group Management | Domain Controller |

## Auditbeleid controleren en inschakelen

Controleer eerst met `auditpol` of de vereiste subcategorieën zowel geslaagde als mislukte acties loggen.

```powershell safe admin
auditpol /get /subcategory:"User Account Management","Security Group Management"
```

Zijn de subcategorieën niet actief, schakel ze dan in. Gebruik in een domeinomgeving bij voorkeur een Group Policy Object (GPO) onder *Computer Configuration -> Policies -> Windows Settings -> Security Settings -> Advanced Audit Policy Configuration* zodat de instelling centraal blijft gehandhaafd.

```powershell change admin
auditpol /set /subcategory:"User Account Management" /success:enable /failure:enable
auditpol /set /subcategory:"Security Group Management" /success:enable /failure:enable
```

## Gebeurtenissen opvragen met PowerShell

Filter het Security-logboek op de laatste 24 uur en lees direct uit wie de wijziging uitvoerde (`SubjectUserName`) en op welk doelaccount of welke groep (`TargetUserName`) de actie plaatsvond.

```powershell safe admin
$events = Get-WinEvent -FilterHashtable @{
    LogName   = 'Security'
    Id        = 4720, 4728, 4732, 4756
    StartTime = (Get-Date).AddHours(-24)
} -ErrorAction SilentlyContinue

$events | ForEach-Object {
    $xml = [xml]$_.ToXml()
    $data = @{}
    foreach ($d in $xml.Event.EventData.Data) { $data[$d.Name] = $d.'#text' }
    [PSCustomObject]@{
        Tijdstip   = $_.TimeCreated
        EventID    = $_.Id
        Uitvoerder = $data['SubjectUserName']
        Doel       = $data['TargetUserName']
        Lid        = $data['MemberName']
    }
} | Format-Table -AutoSize
```

## Voorbeeld

```text output
Tijdstip            EventID Uitvoerder   Doel           Lid
--------            ------- ----------   ----           ---
06-12-2026 10:14:22    4720 admin.sara   svc_backup_02
06-12-2026 10:15:05    4732 admin.sara   Administrators CN=svc_backup_02,OU=ServiceAccounts,DC=lab,DC=local
06-12-2026 10:18:41    4728 admin.sara   Domain Admins  CN=beheer.tom,OU=Beheer,DC=lab,DC=local
```

Controleer bij elke melding of er een goedgekeurde wijzigingsaanvraag (change ticket) bestaat. Een `4720` gevolgd door een `4732` of `4728` buiten werktijd zonder ticket vereist direct nader onderzoek.

## Veelvoorkomende fouten

- **Verouderd auditbeleid overschrijft subcategorieën:** Schakel de GPO-instelling *Audit: Force audit policy subcategory settings* (`SCENoApplyLegacyAuditPolicy`) in, anders kan basis-auditing de gedetailleerde subcategorieën overrulen.
- **Alleen member servers monitoren:** Wijzigingen in `Domain Admins` (`4728`) verschijnen op de Domain Controller waar de wijziging plaatsvindt, niet op een losse bestandsserver. Stuur logs daarom centraal door naar een SIEM of Windows Event Forwarding (WEF).
- **Te klein Security-logboek:** Bij een standaard loggrootte van 20 MB worden gebeurtenissen op een drukke Domain Controller soms binnen enkele uren overschreven. Vergroot het Security-logboek tot minimaal 256 MB tot 1 GB.

## Controle achteraf

Verifieer dat de audit-subcategorieën actief blijven en dat het Security-logboek voldoende opslagcapaciteit heeft zonder dat logs direct wegdraaien.

```powershell safe admin
auditpol /get /subcategory:"User Account Management","Security Group Management"
Get-WinEvent -ListLog Security | Select-Object LogName, IsEnabled, MaximumSizeInBytes, FileSize
```
---
id: security-windows-ntlm-relay-mitigatie-epa-signing
title: Windows NTLM-relay voorkomen met EPA, SMB/LDAP-signing en NTLMv2
category: security
subcategory: Windows-security
description: Verklein het risico op NTLM-relay in Windows-netwerken door SMB-signing, LDAP-signing, LDAP Channel Binding, Extended Protection for Authentication (EPA) en NTLMv2 af te dwingen.
kind: procedure
platform: Windows Server
difficulty: gevorderd
tech: [Windows, PowerShell]
tags: [ntlm-relay, epa, extended-protection, smb-signing, ldap-signing, channel-binding, ntlmv2, kerberos, active-directory, hardening, windows-server, authenticatie]
wp: [P2-K2-W1, P2-K2-W2]
related: [windows-smb-signing-encryptie-ntlm-hardening, security-windows-event-id-4720-4728-4732-accountbeheer, windows-security-event-ids-4624-4625]
status: practice
errorcodes: []
source: Microsoft Learn, OpenSSH en Trivy-documentatie | https://learn.microsoft.com/en-us/windows/security/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een NTLM-relay wordt een onderschepte NTLM-authenticatiepoging real-time doorgestuurd naar een andere dienst, zoals SMB, LDAP of een webportaal op IIS of AD CS. Omdat NTLM van zichzelf geen sessie-integriteit of kanaalbinding afdwingt, kan de doeldienst de doorgestuurde sessie accepteren. Met deze procedure richt je meerdere verdedigingslagen in zodat doorgestuurde NTLM-sessies standaard worden geweigerd.

## Verdedigingslagen tegen NTLM-relay

Een enkele maatregel is niet voldoende, omdat authenticatie over verschillende protocollen kan worden hergebruikt. Beveilig daarom SMB, LDAP, HTTP(S) en het NTLM-protocol in samenhang.

| Protocol of dienst | Defensieve maatregel | Doel van de maatregel |
| --- | --- | --- |
| SMB (clients en servers) | SMB-signing verplicht (`RequireSecuritySignature`) | Voorkomt manipulatie en relay naar bestandsdelen en beheershares |
| LDAP op Domain Controllers | LDAP-signing verplicht (`LDAPServerIntegrity = 2`) | Vereist ondertekende LDAP-sessies op poort 389 |
| LDAPS op Domain Controllers | LDAP Channel Binding (`LdapEnforceChannelBinding = 2`) | Koppelt NTLM-authenticatie aan de onderliggende TLS-tunnel |
| HTTP/HTTPS (IIS, AD CS) | HTTPS met Extended Protection for Authentication (EPA) | Bindt Windows-authenticatie aan het TLS-kanaal van de webserver |
| NTLM-protocol | NTLMv2 afdwingen (`LmCompatibilityLevel = 5`) | Blokkeert verouderde LM- en NTLMv1-authenticatie |

## Huidige instellingen controleren

Inventariseer eerst op een Domain Controller of server welke instellingen momenteel actief zijn voordat je wijzigingen doorvoert.

```powershell safe admin
Get-SmbServerConfiguration | Select-Object EnableSecuritySignature, RequireSecuritySignature
Get-SmbClientConfiguration | Select-Object EnableSecuritySignature, RequireSecuritySignature
Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Parameters' -Name LDAPServerIntegrity, LdapEnforceChannelBinding -ErrorAction SilentlyContinue
Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name LmCompatibilityLevel -ErrorAction SilentlyContinue
```

## Signing, Channel Binding en NTLMv2 afdwingen

Test wijzigingen eerst in een acceptatieomgeving en controleer of legacy-apparaten (zoals multifunctionele printers of oude scanners) nog ongetekende LDAP-binds gebruiken. Pas de instellingen in productie centraal toe via GPO's (*Default Domain Controllers Policy* en een server/werkstation-GPO) of met PowerShell voor directe verificatie in een labomgeving.

```powershell change admin
Set-SmbServerConfiguration -RequireSecuritySignature $true -Force
Set-SmbClientConfiguration -RequireSecuritySignature $true -Force
Set-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Parameters' -Name 'LDAPServerIntegrity' -Type DWord -Value 2
Set-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Services\NTDS\Parameters' -Name 'LdapEnforceChannelBinding' -Type DWord -Value 2
Set-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\Lsa' -Name 'LmCompatibilityLevel' -Type DWord -Value 5
```

Schakel voor IIS-websites met Windows Authentication (zoals AD CS Web Enrollment) altijd HTTPS in en zet in IIS Manager bij *Authentication -> Windows Authentication -> Advanced Settings* de optie **Extended Protection** op `Require`. Schakel ongebruikte webdiensten op AD CS-servers liever volledig uit.

## Voorbeeld

```text output
EnableSecuritySignature RequireSecuritySignature
----------------------- ------------------------
                   True                     True

LDAPServerIntegrity       : 2
LdapEnforceChannelBinding : 2
LmCompatibilityLevel      : 5
```

De waarde `2` bij `LDAPServerIntegrity` betekent dat de Domain Controller altijd ondertekening vereist; `2` bij `LdapEnforceChannelBinding` betekent *Always*. Waarde `5` bij `LmCompatibilityLevel` dwingt *Send NTLMv2 response only. Refuse LM & NTLM* af.

## Veelvoorkomende fouten

- **LDAP-signing afdwingen zonder voorafgaande audit:** Oude applicaties of LDAP-koppelingen kunnen direct uitvallen. Controleer eerst het Directory Service-logboek op Event ID `2889` (ongetekende LDAP-binds) en `3039` (ontbrekende Channel Binding).
- **SMB-signing alleen op servers inschakelen:** Zonder verplichting op clients kan een werkstation alsnog verbinding maken met een niet-ondertekende server. Stel signing altijd in voor zowel server als client.
- **AD CS Web Enrollment over HTTP laten draaien:** EPA werkt alleen in combinatie met TLS (HTTPS). Zonder HTTPS biedt EPA geen bescherming tegen relay richting certificaatdiensten.

## Controle achteraf

Controleer na het doorvoeren of het Directory Service-logboek geen geweigerde legitieme clients meldt en verifieer dat alle beveiligingsinstellingen actief zijn.

```powershell safe admin
Get-WinEvent -FilterHashtable @{LogName='Directory Service'; Id=2889,3039; StartTime=(Get-Date).AddHours(-24)} -ErrorAction SilentlyContinue | Select-Object TimeCreated, Id, Message -First 10
Get-SmbServerConfiguration | Select-Object RequireSecuritySignature
```
---
id: security-linux-ssh-certificaten-ca-vs-authorized-keys
title: Linux SSH-certificaten met eigen CA versus authorized_keys
category: security
subcategory: Linux-security
description: Vergelijk kortlevende OpenSSH-certificaten met statische authorized_keys en richt een interne SSH Certificate Authority defensief in voor centraal toegangsbeheer.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, SSH]
tags: [ssh-certificaten, openssh-ca, authorized-keys, ssh-keygen, trustedusercakeys, short-lived-certificates, linux-security, toegangsbeheer, sleutelbeheer, principals, hardening]
wp: [P2-K2-W1, P2-K2-W2]
related: [ssh-hardening, security-linux-rootless-containers-user-namespaces, security-windows-event-id-4720-4728-4732-accountbeheer]
status: practice
errorcodes: []
source: Microsoft Learn, OpenSSH en Trivy-documentatie | https://learn.microsoft.com/en-us/windows/security/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In kleine omgevingen volstaat een statisch `~/.ssh/authorized_keys`-bestand per server, maar bij tientallen Linux-servers en wisselende beheerders raakt het overzicht snel zoek. Vergeten sleutels van oud-medewerkers blijven vaak maandenlang actief. Met OpenSSH-certificaten vertrouwen servers één interne Certificate Authority (CA) en krijgen beheerders kortlevende certificaten (bijvoorbeeld 8 uur geldig) met duidelijk vastgelegde rechten.

## Vergelijking: authorized_keys versus SSH-certificaten

Onderstaande tabel laat zien waarom SSH-certificaten het sleutelbeheer aanzienlijk veiliger en schaalbaarder maken.

| Kenmerk | Statische `authorized_keys` | OpenSSH-certificaten (eigen CA) |
| --- | --- | --- |
| Sleuteldistributie | Publieke sleutel op elke server plaatsen | Alleen CA-publieke sleutel op servers plaatsen |
| Vervaldatum | Geen automatische verloopdatum | Verplichte geldigheidsduur (bijv. `-V +8h`) |
| Rechten beperken | Per regel op elke server beheren | Centraal vastgelegd via `principals` en `extensions` |
| Toegang intrekken | Sleutel van elke server verwijderen | Automatisch verloop of centrale Key Revocation List (KRL) |
| Audit en herleidbaarheid | Moeilijk te koppelen aan medewerker | Uniek `Key ID` verschijnt direct in `sshd`-logs |

## Gebruikers-CA aanmaken en certificaat uitgeven

Maak de CA-sleutel aan op een afgeschermd beheersysteem (nooit op de doelservers zelf) en bescherm de privésleutel met een sterk wachtwoord of hardwarebeveiliging.

```bash change
ssh-keygen -t ed25519 -f ssh_user_ca -C "Interne SSH User CA"
chmod 600 ssh_user_ca
```

Onderteken daarna de bestaande publieke sleutel van een beheerder (`id_ed25519.pub`). Geef een herleidbaar ID (`-I`), de toegestane Linux-gebruikersnaam (`-n`) en een korte geldigheidsduur (`-V +8h`) mee.

```bash change
ssh-keygen -s ssh_user_ca \
  -I "jan.jansen-20261206" \
  -n beheer \
  -V +8h \
  -z 1042 \
  ~/.ssh/id_ed25519.pub
```

Inspecteer het gegenereerde certificaat om te controleren of de geldigheidsduur en principals exact kloppen.

```bash safe
ssh-keygen -L -f ~/.ssh/id_ed25519-cert.pub
```

## Doelserver configureren met TrustedUserCAKeys

Kopieer alleen de *publieke* CA-sleutel (`ssh_user_ca.pub`) naar `/etc/ssh/trusted-user-ca-keys.pub` op de doelserver en maak een aparte drop-in configuratie voor `sshd` aan.

```bash change admin
install -m 644 -o root -g root ssh_user_ca.pub /etc/ssh/trusted-user-ca-keys.pub
touch /etc/ssh/revoked-keys
chmod 644 /etc/ssh/revoked-keys
cat <<'EOF' > /etc/ssh/sshd_config.d/20-ssh-ca.conf
TrustedUserCAKeys /etc/ssh/trusted-user-ca-keys.pub
RevokedKeys /etc/ssh/revoked-keys
PasswordAuthentication no
EOF
sshd -t && systemctl reload ssh
```

## Voorbeeld

```text output
/home/jan/.ssh/id_ed25519-cert.pub:
        Type: ssh-ed25519-cert-v01@openssh.com user certificate
        Public key: ED25519-CERT SHA256:9xL4pQ8vR2mK...
        Signing CA: ED25519 SHA256:3bT7wN1cH5yZ... (using ssh-ed25519)
        Key ID: "jan.jansen-20261206"
        Serial: 1042
        Valid: from 2026-12-06T08:00:00 to 2026-12-06T16:00:00
        Principals:
                beheer
        Critical Options: (none)
        Extensions:
                permit-pty
                permit-user-rc
```

## Veelvoorkomende fouten

- **Privésleutel van de CA op doelservers plaatsen:** Alleen `ssh_user_ca.pub` hoort op doelservers. Als `ssh_user_ca` lekt, kan iemand geldige certificaten voor alle vertrouwende servers ondertekenen.
- **Certificaten zonder einddatum uitgeven:** Laat `-V` nooit weg; lange of oneindige certificaten doen het grootste voordeel teniet.
- **Te ruime principals toekennen:** Vermijd `root` als principal in standaard gebruikerscertificaten en gebruik een niet-geprivilegieerd account met `sudo`-logging.
- **Geen configuratietest voor herladen:** Voer altijd `sshd -t` uit en houd een tweede SSH-sessie open voordat je `sshd` herlaadt.

## Controle achteraf

Controleer of `sshd` de CA-instellingen daadwerkelijk heeft geladen en verifieer in het logboek dat de aanmelding met certificaat-ID wordt geregistreerd.

```bash safe admin
sshd -T | grep -E "trustedusercakeys|revokedkeys"
journalctl -u ssh -n 10 --no-pager
```
---
id: security-linux-rootless-containers-user-namespaces
title: Linux rootless containers en user namespaces voor isolatie
category: security
subcategory: Containerbeveiliging
description: Verminder de impact van een containeruitbraak door containers rootless te draaien met Linux user namespaces en UID/GID-mapping via /etc/subuid en /etc/subgid.
kind: concept
platform: Docker / Podman
difficulty: gevorderd
tech: [Linux, Docker]
tags: [rootless-containers, user-namespaces, subuid, subgid, podman, docker-rootless, container-isolatie, least-privilege, linux-security, uid-mapping, hardening]
wp: [P2-K2-W1, P2-K2-W2]
related: [linux-containers-docker-security-hardening, security-container-image-scanning-trivy-kwetsbaarheden, security-linux-ssh-certificaten-ca-vs-authorized-keys]
status: practice
errorcodes: []
source: Microsoft Learn, OpenSSH en Trivy-documentatie | https://learn.microsoft.com/en-us/windows/security/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een standaard Docker-installatie draait de daemon als `root` (UID `0`) op het host-systeem. Wanneer een applicatie in de container ook als UID `0` draait en een kwetsbaarheid een containeruitbraak mogelijk maakt, krijgt het proces vaak vergaande rechten op de host. Met **rootless containers** en **Linux user namespaces** draait de volledige containerengine onder een normaal gebruikersaccount, zodat container-root op de host slechts een niet-geprivilegieerde gebruiker is.

## Hoe user namespaces en UID-mapping werken

Een Linux *user namespace* vertaalt gebruikers- en groeps-ID's binnen een container naar een ander, ongeprivilegieerd bereik op de host. De kernel leest dit bereik uit `/etc/subuid` en `/etc/subgid`. Zo wordt UID `0` binnen de container gekoppeld aan bijvoorbeeld host-UID `1000` (`appuser`), en UID `1` tot en met `65536` aan host-UID `100000` tot en met `165535`.

| Modus | Rechten van daemon/runtime | Host-UID van container-root | Impact bij containeruitbraak |
| --- | --- | --- | --- |
| Standaard Docker (rootful) | `root` (UID 0) | `0` (echte host-root) | Hoog: risico op volledige hostovername |
| Docker Rootless | Normale gebruiker (bijv. UID 1000) | Host-UID van de gebruiker | Laag: beperkt tot rechten van die gebruiker |
| Podman Rootless | Daemonless, normale gebruiker | Host-UID van de gebruiker | Laag: geen centrale root-daemon aanwezig |

## Subuid, subgid en kernelinstellingen controleren

Controleer eerst of jouw gebruikersaccount geldige subordinate UID/GID-bereiken heeft en of de benodigde hulppakketten (`uidmap`, `slirp4netns` of `pasta`) aanwezig zijn.

```bash safe
id
grep "^$(whoami):" /etc/subuid /etc/subgid
sysctl kernel.unprivileged_userns_clone 2>/dev/null || true
```

Ontbreekt er een bereik voor een nieuw serviceaccount (bijvoorbeeld `appuser`), wijs dan als beheerder een niet-overlappend bereik van 65.536 ID's toe.

```bash change admin
usermod --add-subuids 100000-165535 --add-subgids 100000-165535 appuser
```

## Rootless container starten en UID-mapping inspecteren

Start als gewone gebruiker een testcontainer met Podman (of Docker Rootless) en bekijk direct hoe de kernel de UID-mapping in `/proc/self/uid_map` vertaalt.

```bash safe
podman run --rm alpine sh -c "id; cat /proc/self/uid_map"
```

Wil je ook op de host bevestigen dat het proces niet als `root` draait, start dan een kortlopende container en controleer het proces met `ps`.

```bash safe
podman run -d --name demo-sleep alpine sleep 30
ps -eo user,uid,pid,cmd | grep "[s]leep 30"
podman rm -f demo-sleep
```

## Voorbeeld

```text output
uid=0(root) gid=0(root) groups=0(root)
         0       1000          1
         1     100000      65536
appuser   1000  48219 sleep 30
```

Binnen de container ziet het proces zichzelf als `uid=0(root)`, maar uit `uid_map` en `ps` blijkt dat het op de host draait als `appuser` (UID `1000`). Een uitbraak levert daardoor geen `root`-rechten op het host-systeem op.

## Veelvoorkomende fouten

- **Geprivilegieerde poorten direct willen binden:** Een rootless gebruiker mag standaard geen poorten onder `1024` (zoals `80` of `443`) openen. Publiceer de container op een hoge poort (bijv. `8080`) achter een reverse proxy, of pas bewust `net.ipv4.ip_unprivileged_port_start` aan.
- **Overlappende ranges in `/etc/subuid`:** Geef elk account een eigen uniek blok van 65.536 ID's zodat containers van verschillende gebruikers elkaars bestanden niet kunnen benaderen.
- **Bestandsrechten bij bind mounts vergeten:** Bestanden die eigendom zijn van `root` op de host zijn vaak niet schrijfbaar vanuit een rootless container. Gebruik waar nodig een gemapte map eigendom van de containergebruiker of Podman-optie `:U` / SELinux-label `:Z`.
- **Docker-socket mounten in containers:** Het doorgeven van `docker.sock` aan een container ondermijnt isolatie volledig; vermijd dit in productie.

## Controle achteraf

Verifieer dat de containerengine expliciet in rootless-modus draait en dat er geen applicatiecontainers als host-UID `0` actief zijn.

```bash safe
podman info --format 'Rootless: {{.Host.Security.Rootless}}'
docker info --format '{{.SecurityOptions}}' 2>/dev/null || true
```
---
id: security-container-image-scanning-trivy-kwetsbaarheden
title: Container-images scannen op kwetsbaarheden met Trivy
category: security
subcategory: Containerbeveiliging
description: Scan container-images automatisch op bekende CVE's, verouderde pakketten en misconfiguraties met Trivy voordat je ze in productie uitrolt.
kind: procedure
platform: Docker / Podman
difficulty: gemiddeld
tech: [Docker, Trivy, Linux]
tags: [trivy, container-image-scanning, cve, kwetsbaarheden, vulnerability-scanning, devsecops, docker-security, sbom, ci-cd, patchmanagement, hardening]
wp: [P2-K2-W2, B1-K2-W2]
related: [linux-containers-docker-security-hardening, security-linux-rootless-containers-user-namespaces, kwetsbaarheden-scannen-nmap]
status: practice
errorcodes: []
source: Microsoft Learn, OpenSSH en Trivy-documentatie | https://learn.microsoft.com/en-us/windows/security/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Container-images bouwen voort op basisimages zoals Debian, Ubuntu of Alpine en bevatten vaak tientallen OS-pakketten en taalbibliotheken. Als één van die onderdelen een bekende kwetsbaarheid (CVE) bevat, rol je dat risico ongemerkt mee uit naar productie. Met **Trivy** scan je images lokaal en in CI/CD-pipelines zodat kritieke kwetsbaarheden en misconfiguraties tijdig worden opgespoord en opgelost.

## Wat Trivy controleert en hoe je bevindingen prioriteert

Trivy ondersteunt meerdere scanners in één commando. Prioriteer bij het oplossen eerst kwetsbaarheden met status `CRITICAL` en `HIGH` waarvoor al een patch beschikbaar is (*fixed version*).

| Trivy-scanner (`--scanners`) | Wat wordt gecontroleerd | Defensieve opvolging |
| --- | --- | --- |
| `vuln` | Bekende CVE's in OS-pakketten (apt/apk/rpm) en applicatiebibliotheken | Basisimage bijwerken of afhankelijkheid patchen |
| `secret` | Per ongeluk ingebakken API-sleutels, wachtwoorden of privésleutels | Secret direct intrekken en via runtime-secrets injecteren |
| `misconfig` | Onveilige Dockerfile- of configuratie-instellingen (zoals `USER root`) | Dockerfile aanpassen met niet-root gebruiker en minimale rechten |
| `license` | Softwarelicenties in meegeleverde pakketten | Controleren tegen organisatiebeleid |

## Een container-image scannen met Trivy

Voer eerst een overzichtelijke scan uit op een concreet getagd image. Filter op ernstige kwetsbaarheden waarvoor een update beschikbaar is om ruis te beperken.

```bash safe
trivy image --severity HIGH,CRITICAL --ignore-unfixed --scanners vuln,secret nginx:1.27-alpine
```

Wil je de scan inzetten als verplichte kwaliteitscontrole (quality gate) in een CI/CD-pipeline, voeg dan `--exit-code 1` toe. De opdracht faalt dan automatisch zodra een patchbare `HIGH`- of `CRITICAL`-kwetsbaarheid wordt gevonden.

```bash safe
trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 mijnapp:1.4.2
```

Voor documentatie en audittrajecten kun je tevens een Software Bill of Materials (SBOM) in CycloneDX-formaat exporteren.

```bash safe
trivy image --format cyclonedx --output sbom-mijnapp.json mijnapp:1.4.2
```

## Kwetsbaarheden verhelpen en opnieuw bouwen

Los bevindingen altijd op bij de bron: kies een recenter en compacter basisimage (zoals `alpine` of `distroless`), werk pakketten bij tijdens de build en herbouw het image zonder verouderde cache.

```bash change
docker build --pull --no-cache -t mijnapp:1.4.3 .
```

## Voorbeeld

```text output
nginx:1.27-alpine (alpine 3.20.3)
=================================
Total: 2 (HIGH: 1, CRITICAL: 1)

┌──────────┬────────────────┬──────────┬────────┬───────────────────┬───────────────┬─────────────────────────────────────────┐
│ Library  │ Vulnerability  │ Severity │ Status │ Installed Version │ Fixed Version │                  Title                  │
├──────────┼────────────────┼──────────┼────────┼───────────────────┼───────────────┼─────────────────────────────────────────┤
│ openssl  │ CVE-2026-0001  │ CRITICAL │ fixed  │ 3.3.1-r1          │ 3.3.2-r0      │ Buffer overflow in TLS-verwerking       │
│ curl     │ CVE-2026-0042  │ HIGH     │ fixed  │ 8.9.1-r0          │ 8.10.0-r0     │ Onjuiste certificaatvalidatie in proxy  │
└──────────┴────────────────┴──────────┴────────┴───────────────────┴───────────────┴─────────────────────────────────────────┘
```

In dit voorbeeld hebben beide meldingen een `Fixed Version`. Door het basisimage bij te werken en opnieuw te bouwen verdwijnen beide bevindingen.

## Veelvoorkomende fouten

- **Scannen op de tag `:latest`:** Deze tag verandert voortdurend en maakt testresultaten onbetrouwbaar. Pin images altijd op een vaste versietag of SHA256-digest.
- **Blind uitzonderingen toevoegen in `.trivyignore`:** Negeer een CVE alleen na aantoonbare risicoanalyse en zet altijd een vervaldatum (`exp:YYYY-MM-DD`) bij de uitzondering.
- **Alleen scannen tijdens de build:** Nieuwe CVE's worden ook ontdekt nadat een image al in productie draait. Plan daarom dagelijkse herscans van draaiende images in.
- **Verouderde kwetsbaarhedendatabase gebruiken:** Controleer in offline of gesloten omgevingen dat de Trivy-database regelmatig wordt bijgewerkt.

## Controle achteraf

Scan het herbouwde image opnieuw met `--exit-code 1` en bevestig dat er geen patchbare `HIGH`- of `CRITICAL`-kwetsbaarheden of secrets meer aanwezig zijn.

```bash safe
trivy image --severity HIGH,CRITICAL --ignore-unfixed --scanners vuln,secret --exit-code 1 mijnapp:1.4.3
echo "Exit code: $?"
```
