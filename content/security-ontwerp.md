---
id: cia-triad-least-privilege
title: CIA-triad en least privilege
category: security
subcategory: Principes
description: Uitleg van vertrouwelijkheid, integriteit en beschikbaarheid, en van het principe van minimale rechten met controles op Windows en Linux.
kind: concept
platform: Platformonafhankelijk
version: Conceptueel; de controlevoorbeelden werken op Windows 10/11 (PowerShell 5.1+) en op gangbare Linux-distributies
difficulty: beginner
tech: [PowerShell, Bash, Active Directory]
tags: [cia, cia-triad, vertrouwelijkheid, integriteit, beschikbaarheid, confidentiality, integrity, availability, least privilege, minimale rechten, need to know, scheiding van functies, separation of duties, rbac, autorisatie]
wp: [P2-K2-W1, B1-K1-W2]
related: [mfa-authenticatie, hardening-checklist-windows-linux, technische-risicoanalyse, sql-gebruikers-rollen-rechten, lokale-gebruikers-groepen, linux-gebruikers-groepen-sudo]
rights: Geen verhoogde rechten nodig voor de leesopdrachten
status: general
source: Authorization Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html | general | 2026-12
source: Get-LocalGroupMember | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.localaccounts/get-localgroupmember | official | 2026-12
---

## Doel

Elke securitymaatregel is terug te voeren op een van drie doelen. De CIA-triad geeft je de woorden om een risico of maatregel eenduidig te benoemen. Least privilege is het belangrijkste ontwerpprincipe om die doelen te halen: niemand krijgt meer rechten dan nodig is voor de taak.

## De drie doelen

| Doel | Vraag | Voorbeeldmaatregel | Voorbeeld van falen |
|---|---|---|---|
| Vertrouwelijkheid (confidentiality) | Wie mag dit zien? | NTFS-rechten, versleuteling, MFA | Personeelsdossier staat op een share voor iedereen |
| Integriteit (integrity) | Is dit ongewijzigd en betrouwbaar? | Hashes, digitale handtekeningen, auditlogging | Een gebruiker past ongemerkt een prijslijst aan |
| Beschikbaarheid (availability) | Kan ik er op tijd bij? | Back-ups, redundantie, patchen, monitoring | Ransomware versleutelt de fileserver |

Maatregelen werken soms tegen elkaar: sterke versleuteling helpt vertrouwelijkheid maar maakt herstel lastiger als een sleutel kwijt is. Noteer daarom bij een ontwerpkeuze welk doel je verbetert en welk doel je mogelijk verzwakt.

## Least privilege in de praktijk

- Geef rechten aan **groepen op basis van functie** (rolgebaseerd, RBAC), niet aan losse personen.
- Gebruik voor dagelijks werk een standaardaccount en een apart beheeraccount voor beheertaken.
- Geef serviceaccounts alleen de rechten die de applicatie nodig heeft, nooit standaard Domain Admin of root.
- Pas **need to know** toe: toegang tot data alleen als de functie dat vereist.
- Scheid functies (separation of duties): wie een wijziging aanvraagt, keurt hem niet zelf goed.
- Verlopen rechten opruimen: herzie groepslidmaatschappen periodiek en bij functiewijziging of uitdiensttreding.

## Controles

Wie zit er in de lokale beheerdersgroep van deze Windows-computer?

```powershell safe
Get-LocalGroupMember -Group "Administrators"
```

Op een Nederlandstalige Windows kan de groep `Administrators` ook `Beheerders` heten; gebruik dan de lokale naam.

```cmd safe
net localgroup Administrators
```

Linux: welke gebruikers mogen sudo gebruiken en wat mag de huidige gebruiker?

```bash safe
getent group sudo
sudo -l
```

## Verwachte uitvoer

```text output
ObjectClass Name              PrincipalSource
----------- ----              ---------------
User        PC01\Beheer       Local
Group       CONTOSO\Domain Admins   ActiveDirectory
```

Verwacht een korte lijst. Staan er persoonlijke gebruikersaccounts in, dan is dat een bevinding om te beoordelen.

## Veelvoorkomende fouten

- Rechten verlenen aan een individu "tijdelijk" en nooit meer intrekken.
- Een gedeeld beheeraccount gebruiken, waardoor de audit trail niet meer aan een persoon te koppelen is.
- Beschikbaarheid vergeten: alleen aan geheimhouding denken en geen back-up of herstelplan hebben.

## Controle achteraf

Controleer na een rechtenwijziging met een testaccount van de betreffende rol dat de taak nog uitvoerbaar is (geen te strakke rechten) en dat een niet-bevoegde rol de gegevens niet kan benaderen.

> [!INFO] Least privilege is een principe, geen instelling. Je bereikt het met een combinatie van groepsontwerp, aparte beheeraccounts en periodieke controle.

---
id: mfa-authenticatie
title: Meervoudige authenticatie (MFA) en authenticatiemethoden
category: security
subcategory: Authenticatie
description: Uitleg van authenticatiefactoren, TOTP, pushmeldingen en FIDO2-sleutels en hoe je MFA veilig en beheersbaar uitrolt.
kind: concept
platform: Platformonafhankelijk
version: Conceptueel; geldt voor elke dienst met MFA-ondersteuning
difficulty: beginner
tech: [MFA, TOTP, FIDO2]
tags: [mfa, 2fa, tweefactorauthenticatie, meervoudige authenticatie, totp, otp, fido2, webauthn, passkey, authenticator, backup codes, break glass, mfa fatigue, phishing-resistent]
wp: [P2-K2-W1, B1-K1-W2]
related: [cia-triad-least-privilege, phishingincident-procedure, hardening-checklist-windows-linux]
rights: Geen verhoogde rechten nodig voor het begrip; beheer van MFA vraagt beheerrechten in de betreffende dienst
status: practice
source: Multifactor Authentication Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html | general | 2026-12
source: RFC 6238 TOTP | https://www.rfc-editor.org/rfc/rfc6238 | official | 2026-12
---

## Doel

Een wachtwoord alleen is zwak: het kan gephisht, hergebruikt of gelekt worden. MFA vraagt minstens twee verschillende soorten bewijs, zodat een gestolen wachtwoord op zichzelf niet genoeg is.

## Factoren

| Factor | Voorbeeld |
|---|---|
| Iets wat je weet | Wachtwoord, pincode |
| Iets wat je hebt | Telefoon met authenticator-app, hardwaresleutel, smartcard |
| Iets wat je bent | Vingerafdruk, gezichtsherkenning |

Twee wachtwoorden zijn geen MFA: beide zijn "iets wat je weet". Een wachtwoord plus een code uit een app is wel MFA.

## Methoden vergeleken

| Methode | Sterkte | Aandachtspunt |
|---|---|---|
| SMS-code | Beter dan niets | Kwetsbaar voor SIM-swap en onderschepping; liefst vermijden |
| TOTP-app (6-cijferige code, RFC 6238) | Goed | Code kan op een nepsite worden ingevoerd en direct doorgestuurd |
| Pushmelding met nummervergelijking | Goed | Gevoelig voor MFA-fatigue als gebruikers blind op Goedkeuren tikken |
| FIDO2/WebAuthn-sleutel of passkey | Zeer goed | Bindt de login aan het echte domein en is daardoor phishing-resistent; vraagt een reservemethode |

## Uitrol-aanpak

1. Begin met beheeraccounts en externe toegang (VPN, webmail, beheerportalen).
2. Breid uit naar alle gebruikers; communiceer vooraf wat er verandert en geef een korte handleiding.
3. Registreer minstens twee methoden per gebruiker, zodat een kwijtgeraakte telefoon geen blokkade wordt.
4. Richt een **break-glass-account** in met een sterk, offline bewaard wachtwoord, uitgesloten van MFA-beleid dat de beheerder zelf kan buitensluiten, en bewaak elk gebruik ervan met een alarm.
5. Leg het herstelproces vast: hoe verifieert de servicedesk dat de beller echt de eigenaar is voordat MFA wordt gereset?

## Veelvoorkomende fouten

- Servicedesk reset MFA na een telefoontje zonder identiteitscontrole; aanvallers gebruiken dit als route.
- Geen reservemethode: een kapotte telefoon betekent dat iemand dagen niet kan werken.
- Backup-codes opgeslagen in dezelfde mailbox die ze beschermen.
- Uitzonderingen voor "lastige" accounts die nooit worden opgeheven.

## Controle achteraf

- Rapporteer het percentage gebruikers met MFA, uitgesplitst naar beheerders en gewone gebruikers.
- Test periodiek het break-glass-account en het herstelproces.
- Controleer in de aanmeldlogs op een patroon van veel geweigerde pushmeldingen: dat wijst op een lopende aanval.

> [!TIP] Kies waar mogelijk voor phishing-resistente methoden (FIDO2) voor beheerders en andere gebruikers met veel rechten.

---
id: windows-firewall-regels
title: Windows Firewall beheren met PowerShell en netsh
category: security
subcategory: Firewalls
description: Firewallprofielen controleren en inkomende regels toevoegen, uitschakelen en verwijderen met New-NetFirewallRule, Get-NetFirewallRule en netsh advfirewall.
kind: command
platform: Windows 10/11, Windows Server
version: Windows 10 22H2, Windows 11 23H2+; Windows Server 2016 en hoger. NetSecurity-module en netsh advfirewall bestaan sinds Windows 8 en Server 2012
difficulty: gemiddeld
tech: [PowerShell, CMD, Windows Firewall, netsh]
tags: [firewall, windows firewall, windows defender firewall, new-netfirewallrule, get-netfirewallrule, netsh advfirewall, poort openen, inbound rule, uitgaande regel, firewallprofiel, domain private public, auditpol]
wp: [P2-K2-W1, B1-K2-W1, B1-K2-W2]
related: [hardening-checklist-windows-linux, verdachte-processen-netwerkverbindingen, ssh-hardening, remote-desktop-inschakelen-gebruiken, test-netconnection, linux-ufw-firewall]
rights: Lezen kan zonder verhoogde rechten; regels wijzigen vraagt Administrator
status: official
errorcodes: [5156, 5157]
source: New-NetFirewallRule | https://learn.microsoft.com/en-us/powershell/module/netsecurity/new-netfirewallrule | official | 2026-12
source: netsh advfirewall | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/netsh-advfirewall | unverified | 2026-12
---

## Doel

Controleren of Windows Firewall aan staat en gericht poorten of programma's toestaan, zonder de firewall uit te zetten.

## Wanneer gebruik je dit?

- Een applicatie of dienst moet bereikbaar worden vanaf een bepaald netwerk (bijvoorbeeld poort 8080 voor een intranetsite).
- Je wilt controleren welke regels actief zijn, bijvoorbeeld na een securitymelding.
- Een verbinding mislukt en je wilt uitsluiten dat de firewall hem blokkeert.

## Commando's

Status van de drie profielen (Domain, Private, Public) en de standaardacties:

```powershell safe
Get-NetFirewallProfile | Select-Object Name, Enabled, DefaultInboundAction, DefaultOutboundAction
```

Actieve toestaan-regels voor inkomend verkeer, en de poort bij één regel:

```powershell safe
Get-NetFirewallRule -Direction Inbound -Enabled True -Action Allow | Select-Object DisplayName, Profile
Get-NetFirewallRule -DisplayName "Intranet 8080" | Get-NetFirewallPortFilter
```

Een regel toevoegen die alleen verkeer vanaf het beheernetwerk toestaat:

```powershell change admin
New-NetFirewallRule -DisplayName "Intranet 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow -Profile Domain,Private -RemoteAddress 10.10.30.0/24
```

Regel tijdelijk uitschakelen, weer inschakelen of verwijderen:

```powershell change admin
Disable-NetFirewallRule -DisplayName "Intranet 8080"
Enable-NetFirewallRule -DisplayName "Intranet 8080"
Remove-NetFirewallRule -DisplayName "Intranet 8080"
```

Gelijkwaardig met `netsh advfirewall` (CMD):

```cmd safe
netsh advfirewall show allprofiles state
```

```cmd change admin
netsh advfirewall firewall add rule name="Intranet 8080" dir=in action=allow protocol=TCP localport=8080 remoteip=10.10.30.0/24 profile=domain,private
netsh advfirewall firewall delete rule name="Intranet 8080"
```

Blokkades zichtbaar maken (Security-log, gebeurtenis 5157 = blokkade, 5156 = toegestaan):

```cmd change admin
auditpol /set /subcategory:"Filtering Platform Connection" /failure:enable
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-DisplayName` | Leesbare naam van de regel; kies een duidelijke, unieke naam |
| `-Direction` | `Inbound` of `Outbound` |
| `-Action` | `Allow` of `Block` |
| `-Protocol` | Bijvoorbeeld `TCP` of `UDP` |
| `-LocalPort` | Poort of poortbereik op deze computer |
| `-RemoteAddress` | Toegestane bronadres(sen) of subnet; beperk dit zo veel mogelijk |
| `-Profile` | `Domain`, `Private`, `Public` of `Any` |
| `-Program` | Pad naar het uitvoerbare bestand, als alternatief voor een poort |

## Verwachte uitvoer

```text output
Name    Enabled DefaultInboundAction DefaultOutboundAction
----    ------- -------------------- ---------------------
Domain     True                Block                 Allow
Private    True                Block                 Allow
Public     True                Block                 Allow
```

## Veelvoorkomende fouten

- `No MSFT_NetFirewallRule objects found with property 'DisplayName' equal to ...`: de naam klopt niet precies. Zoek met `Get-NetFirewallRule -DisplayName "*8080*"`.
- Regel aangemaakt maar verbinding mislukt: controleer het profiel. Een netwerk dat als Public is geclassificeerd valt niet onder een regel met alleen `Domain,Private`.
- Regel wijzigen zonder verhoogde rechten geeft een toegangsfout; start PowerShell als Administrator.
- Groepsbeleid (GPO) kan lokale regels overschrijven of uitschakelen; in dat geval moet de regel in het GPO worden aangepast.

## Controle achteraf

1. Toon de regel en de poortfilter opnieuw met de leescommando's hierboven.
2. Test vanaf de client: `Test-NetConnection -ComputerName srv01 -Port 8080`.
3. Controleer dat een niet-toegestaan netwerk de poort niet kan bereiken.

> [!WAARSCHUWING] Zet Windows Firewall niet uit om iets "even te testen". Maak liever een specifieke regel en verwijder die na de test. Op een server via RDP kun je jezelf buitensluiten als je de regel voor poort 3389 verwijdert of de standaardactie op Block zet zonder uitzondering.

> [!TIP] Exporteer de huidige configuratie voor een wijziging: `netsh advfirewall export "C:\Temp\firewall-voor.wfw"`. Met `netsh advfirewall import` zet je hem terug.

---
id: ssh-hardening
title: SSH-server beveiligen (sshd_config)
category: security
subcategory: Hardening
description: OpenSSH-server veiliger instellen met sleutels, root-login uit en een toegestane gebruikerslijst, inclusief veilig testen en herladen zonder jezelf buiten te sluiten.
kind: procedure
platform: Linux (Debian/Ubuntu); OpenSSH-server
version: OpenSSH 8.x en nieuwer; servicenaam is ssh op Debian/Ubuntu en sshd op RHEL-achtige distributies. Controleer het gedrag per distributieversie
difficulty: gemiddeld
tech: [Bash, OpenSSH, Linux, systemd]
tags: [ssh, sshd, sshd_config, hardening, openssh, key-based login, sleutelauthenticatie, permitrootlogin, passwordauthentication, allowusers, sshd -t, ssh-keygen, ssh-copy-id, fail2ban]
wp: [P2-K2-W1, B1-K2-W1]
related: [hardening-checklist-windows-linux, mfa-authenticatie, patchmanagement-procedure, windows-firewall-regels, linux-ssh-sleutels, linux-ufw-firewall]
rights: root of sudo
status: official
source: sshd_config(5) | https://man.openbsd.org/sshd_config | official | 2026-12
source: sshd(8) | https://man.openbsd.org/sshd | official | 2026-12
---

## Doel

De SSH-dienst zo instellen dat alleen bedoelde gebruikers met een sleutel kunnen inloggen, en elke wijziging controleren voordat je hem activeert.

## Wanneer gebruik je dit?

Bij het opleveren van een nieuwe Linux-server of wanneer in `/var/log/auth.log` veel mislukte inlogpogingen vanaf internet staan.

## Procedure

1. Open **twee** sessies naar de server en laat de tweede openstaan als noodingang.
2. Zet eerst een sleutel klaar voor je eigen account (stap hieronder) en test dat inloggen met de sleutel werkt.
3. Maak een back-up van de configuratie.
4. Pas de instellingen aan.
5. Test de syntaxis met `sshd -t`.
6. Herlaad de dienst en test in een **nieuwe** sessie, terwijl de oude open blijft.

Sleutel aanmaken op je eigen werkstation en naar de server kopieren:

```bash change
ssh-keygen -t ed25519 -C "beheer@werkstation"
ssh-copy-id beheer@srv-linux01
```

Back-up van de configuratie:

```bash change admin
sudo cp /etc/ssh/sshd_config /etc/ssh/sshd_config.bak
```

Aanbevolen instellingen in `/etc/ssh/sshd_config`:

```ini
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
LoginGraceTime 30
X11Forwarding no
AllowUsers beheer jan
```

Controleren en herladen:

```bash safe admin
sudo sshd -t
sudo sshd -T | grep -Ei "permitrootlogin|passwordauthentication|allowusers"
```

```bash change admin
sudo systemctl reload ssh
```

## Parameters

| Instelling | Effect |
|---|---|
| `PermitRootLogin no` | Rechtstreeks inloggen als root is niet toegestaan; gebruik een gewone account met sudo |
| `PasswordAuthentication no` | Alleen sleutels, geen wachtwoorden; stopt wachtwoord-bruteforce |
| `AllowUsers` | Alleen de genoemde accounts mogen inloggen |
| `MaxAuthTries` | Aantal authenticatiepogingen per verbinding |
| `LoginGraceTime` | Seconden waarbinnen de login moet slagen |

## Verwachte uitvoer

`sshd -t` geeft bij een geldige configuratie geen uitvoer en exitcode 0. `sshd -T` toont de effectieve instellingen:

```text output
permitrootlogin no
passwordauthentication no
allowusers beheer jan
```

## Veelvoorkomende fouten

- `Permission denied (publickey)` na het uitzetten van wachtwoorden: de sleutel staat niet in `~/.ssh/authorized_keys` van die gebruiker, of de rechten kloppen niet (map `~/.ssh` 700, bestand 600).
- `sshd -t` meldt een regelnummer met `Bad configuration option`: typefout in de optienaam.
- Wijziging heeft geen effect: in `sshd_config` wint de **eerste** waarde per instelling, ook uit bestanden die via `Include /etc/ssh/sshd_config.d/*.conf` worden geladen. Controleer met `sshd -T` wat daadwerkelijk geldt.
- Op RHEL-achtige systemen heet de service `sshd`: gebruik `systemctl reload sshd`.

## Controle achteraf

1. Log in met een nieuwe sessie met je sleutel.
2. Probeer van een testaccount dat niet in `AllowUsers` staat in te loggen: dit moet mislukken.
3. Probeer `ssh -o PubkeyAuthentication=no beheer@srv-linux01`: het wachtwoord mag niet meer worden geaccepteerd.

> [!WAARSCHUWING] Sluit je huidige sessie pas als de test in de nieuwe sessie is geslaagd. Zet `PasswordAuthentication no` nooit aan voordat je weet dat sleutelinlog werkt. Een `reload` laat bestaande verbindingen intact; een `restart` van de dienst op een server zonder console kan bij een fout leiden tot buitensluiten.

> [!VERIFIEER] Op nieuwere Ubuntu-versies kan SSH via socket-activatie draaien. Het wijzigen van de poort werkt dan via andere instellingen; raadpleeg de documentatie van jouw versie. Overweeg aanvullend fail2ban of een firewallregel die SSH tot het beheernetwerk beperkt.

---
id: tls-certificaten-openssl
title: TLS en certificaten controleren met openssl
category: security
subcategory: TLS en certificaten
description: Een TLS-verbinding testen met openssl s_client, de einddatum van een certificaat uitlezen met x509 en veelvoorkomende verificatiefouten duiden.
kind: command
platform: Linux, macOS en Windows met OpenSSL geïnstalleerd; certificaatopslag in Windows via PowerShell
version: OpenSSL 1.1.1 en 3.x; uitvoer en opties verschillen licht per versie
difficulty: gemiddeld
tech: [OpenSSL, TLS, PowerShell, Bash]
tags: [tls, ssl, certificaat, certificate, openssl, s_client, x509, enddate, notafter, verlopen certificaat, expired, keten, chain, sni, servername, checkend, self-signed, cert store]
wp: [P2-K2-W1, B1-K2-W2, B1-K3-W2]
related: [hardening-checklist-windows-linux, ssh-hardening, capaciteitsplanning, http-statuscodes-rest]
rights: Geen verhoogde rechten nodig
status: official
errorcodes: [verify return code 0, verify return code 10, verify return code 18, verify return code 20, verify return code 21]
source: openssl-s_client | https://docs.openssl.org/master/man1/openssl-s_client/ | official | 2026-12
source: openssl-x509 | https://docs.openssl.org/master/man1/openssl-x509/ | official | 2026-12
---

## Doel

Nagaan welk certificaat een server toont, tot wanneer het geldig is en of de keten klopt. Dit voorkomt verrassingen als een certificaat verloopt.

## Wanneer gebruik je dit?

- Een browser of applicatie meldt een certificaatfout.
- Je wilt de einddatum van een certificaat vooraf controleren in een beheerlijst.
- Je test of een dienst op een niet-standaardpoort (bijvoorbeeld LDAPS 636) TLS aanbiedt.

## Commando's

Verbinding opbouwen en het servercertificaat tonen. `-servername` stuurt SNI mee, nodig als meerdere sites op één IP-adres draaien. `</dev/null` zorgt dat het commando stopt in plaats van op invoer te wachten:

```bash safe
openssl s_client -connect www.example.com:443 -servername www.example.com </dev/null
```

Alleen onderwerp, uitgever en einddatum van het servercertificaat:

```bash safe
openssl s_client -connect www.example.com:443 -servername www.example.com </dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -enddate
```

Een certificaatbestand lezen, en controleren of het binnen 30 dagen (2592000 seconden) verloopt:

```bash safe
openssl x509 -in cert.pem -noout -enddate
openssl x509 -in cert.pem -noout -checkend 2592000
```

Een specifieke TLS-versie afdwingen om te testen wat de server nog accepteert:

```bash safe
openssl s_client -connect www.example.com:443 -servername www.example.com -tls1_2 </dev/null
```

Certificaten in de Windows-certificaatopslag van deze computer, gesorteerd op einddatum:

```powershell safe
Get-ChildItem Cert:\LocalMachine\My | Sort-Object NotAfter | Select-Object Subject, NotAfter, Thumbprint
```

## Parameters

| Optie | Betekenis |
|---|---|
| `-connect host:poort` | Doel van de verbinding |
| `-servername naam` | SNI-naam die naar de server wordt gestuurd |
| `-noout` | Toon het certificaat zelf niet, alleen de gevraagde velden |
| `-enddate` | Toon de einddatum (`notAfter=`) |
| `-checkend n` | Exitcode 0 als het certificaat over n seconden nog geldig is, anders 1 |
| `-tls1_2`, `-tls1_3` | Beperk de test tot die protocolversie |

## Verwachte uitvoer

```text output
subject=CN = www.example.com
issuer=C = US, O = Example CA, CN = Example Issuing CA 1
notAfter=Mar  1 12:00:00 2027 GMT
```

Onderaan de volledige `s_client`-uitvoer staat `Verify return code: 0 (ok)` als de keten vertrouwd is.

## Veelvoorkomende fouten

| Melding | Betekenis en aanpak |
|---|---|
| `Verify return code: 10 (certificate has expired)` | Certificaat is verlopen; vernieuw het |
| `Verify return code: 18 (self-signed certificate)` | Zelfondertekend; alleen acceptabel voor testsystemen of als je de CA zelf vertrouwt |
| `Verify return code: 20 (unable to get local issuer certificate)` | De uitgevende CA ontbreekt op de client of de tussenliggende CA ontbreekt op de server; installeer de volledige keten op de server |
| `Verify return code: 21 (unable to verify the first certificate)` | Vergelijkbaar: de keten is onvolledig |
| Time-out of `Connection refused` | Poort dicht of geblokkeerd door een firewall |
| Verkeerd certificaat getoond | `-servername` vergeten, waardoor de standaardsite antwoordt |

## Controle achteraf

Na het vernieuwen van een certificaat voer je het s_client-commando opnieuw uit en controleer je de nieuwe `notAfter`. Test ook de applicaties die het certificaat gebruiken, want sommige moeten herstart worden.

> [!WAARSCHUWING] Gebruik `s_client` alleen tegen systemen waar je toestemming voor hebt. Schakel nooit certificaatcontrole uit in productie om een fout te omzeilen; los de oorzaak (keten, naam, datum) op.

---
id: verdachte-processen-netwerkverbindingen
title: Verdachte processen en netwerkverbindingen onderzoeken
category: security
subcategory: Detectie
description: Op een eigen of toegestaan systeem actieve netwerkverbindingen koppelen aan processen met Get-NetTCPConnection, Get-Process en netstat -ano.
kind: command
platform: Windows 10/11, Windows Server; Linux voor de aanvullende ss-opdrachten
version: Windows 10 22H2, Windows 11 23H2+; NetTCPIP-module vanaf Windows 8 en Server 2012. Linux-opdrachten gelden voor iproute2 op gangbare distributies
difficulty: gemiddeld
tech: [PowerShell, CMD, netstat, Bash]
tags: [verdacht proces, netwerkverbinding, get-nettcpconnection, get-process, netstat, netstat -ano, owningprocess, pid, tasklist, malware, c2, ss, listening port, luisterende poort, authenticode, incident, triage]
wp: [P2-K2-W2, B1-K2-W2, B1-K1-W1]
related: [incidentrespons-fasen, windows-firewall-regels, phishingincident-procedure, netstat-ss, linux-processen-ps-top-kill, services-processen-beheren]
rights: Standaard geen; Administrator is nodig voor netstat -b en om het pad van processen van andere gebruikers te zien
status: official
source: Get-NetTCPConnection | https://learn.microsoft.com/en-us/powershell/module/nettcpip/get-nettcpconnection | official | 2026-12
source: netstat | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/netstat | official | 2026-12
source: Get-Process | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-process | official | 2026-12
---

## Doel

Vaststellen welk proces welke verbinding heeft, zodat je een onbekende verbinding kunt beoordelen als onderdeel van triage.

> [!WAARSCHUWING] Gebruik dit uitsluitend op systemen die van jou zijn of waarvoor je expliciet toestemming hebt. Een onbekende verbinding is een aanwijzing, geen bewijs: veel legitieme programma's maken verbindingen naar onbekende adressen.

## Wanneer gebruik je dit?

- Een virusscanner of SOC-melding wijst op ongebruikelijk verkeer.
- Een computer is traag of de netwerklijn is onverwacht druk.
- Je wilt na een incident weten welke poorten luisteren.

## Commando's

Alle opgebouwde verbindingen met procesnaam. De berekende kolom zoekt de naam bij het proces-id:

```powershell safe
Get-NetTCPConnection -State Established |
  Select-Object LocalPort, RemoteAddress, RemotePort, OwningProcess,
    @{Name='Proces'; Expression={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName}} |
  Sort-Object Proces
```

Luisterende poorten (welke diensten bieden zich aan):

```powershell safe
Get-NetTCPConnection -State Listen | Sort-Object LocalPort | Select-Object LocalAddress, LocalPort, OwningProcess
```

Details van een verdacht proces (pad, starttijd) en de digitale handtekening en hash van het bestand:

```powershell safe
Get-Process -Id 4321 | Select-Object Id, ProcessName, Path, StartTime
Get-AuthenticodeSignature -FilePath "C:\Users\jan\AppData\Local\Temp\update.exe"
Get-FileHash -Path "C:\Users\jan\AppData\Local\Temp\update.exe" -Algorithm SHA256
```

Dezelfde basisinformatie met klassieke tools:

```cmd safe
netstat -ano
tasklist /svc /fi "PID eq 4321"
```

Als Administrator ook de uitvoerbare naam per verbinding (`-b`):

```cmd safe admin
netstat -anb
```

Linux: luisterende poorten en actieve verbindingen met proces (root nodig om alle processen te zien):

```bash safe admin
sudo ss -tulpn
sudo ss -tnp
```

## Parameters

| Optie | Betekenis |
|---|---|
| `-State Established` of `Listen` | Filter op verbindingsstatus |
| `OwningProcess` | PID van het proces dat de verbinding bezit |
| `netstat -a` | Alle verbindingen en luisterende poorten |
| `netstat -n` | Adressen en poorten numeriek, geen naamresolutie |
| `netstat -o` | Toon het proces-id per verbinding |
| `netstat -b` | Toon het uitvoerbare bestand (Administrator) |
| `ss -tulpn` | TCP en UDP, luisterend, met proces, numeriek |

## Verwachte uitvoer

```text output
LocalPort RemoteAddress  RemotePort OwningProcess Proces
--------- -------------  ---------- ------------- ------
    52311 142.250.179.67        443          6120 chrome
    49822 10.10.20.15           445             4 System
```

## Beoordeling

1. Is het proces bekend en staat het in een normaal pad (`C:\Program Files\...`, `C:\Windows\System32`)?
2. Draait het vanuit `AppData`, `Temp` of `Downloads`? Dat is verdachter.
3. Is het bestand digitaal ondertekend door een uitgever die je verwacht (`Get-AuthenticodeSignature`, status `Valid`)?
4. Zoek de SHA256-hash op in een bedreigingsdatabase van je organisatie of een publieke dienst. Upload geen bedrijfsbestanden naar externe diensten zonder toestemming.
5. Twijfel je: volg de incidentresponsprocedure en isoleer het systeem in plaats van het proces direct te stoppen.

## Veelvoorkomende fouten

- `Get-Process : Cannot find a process with the process identifier ...`: het proces is al beëindigd; verbindingen veranderen snel. Voer het commando opnieuw uit of leg eerst de uitvoer vast.
- `Path` is leeg: zonder verhoogde rechten is het pad van systeem- of andermans processen niet leesbaar.
- Alleen naar de procesnaam kijken: malware kan een bekende naam gebruiken. Kijk ook naar pad en handtekening.

## Controle achteraf

Sla de uitvoer op met tijdstip, bijvoorbeeld met `Export-Csv C:\Temp\verbindingen.csv -NoTypeInformation` aan het eind van de pijplijn, en voeg die toe aan het incidentdossier.

> [!WAARSCHUWING] Beëindig een verdacht proces niet zonder overleg als je forensische sporen wilt bewaren. Stoppen of verwijderen kan bewijs vernietigen en geeft een aanvaller een seintje.

---
id: incidentrespons-fasen
title: Incidentrespons, de zes fasen
category: security
subcategory: Incidentrespons
description: Overzicht van de fasen voorbereiden, detecteren, containment, eradication, recovery en lessen leren, met per fase concrete acties en documentatie.
kind: concept
platform: Platformonafhankelijk
version: Conceptueel raamwerk; fasenamen verschillen per organisatie en standaard
difficulty: gemiddeld
tech: [Incidentrespons]
tags: [incident, incidentrespons, incident response, ir, containment, eradication, recovery, lessons learned, nist 800-61, forensisch, beveiligingsincident, datalek, meldplicht, escalatie, playbook, chain of custody]
wp: [P2-K2-W2, P2-K2-W1]
related: [phishingincident-procedure, verdachte-processen-netwerkverbindingen, patchmanagement-procedure, technische-risicoanalyse, logs-verzamelen-interpreteren, oplossing-documenteren-escaleren]
rights: Afhankelijk van de actie; rechten voor isolatie van systemen worden vooraf vastgelegd in het incidentplan
status: practice
source: NIST SP 800-61 (Computer Security Incident Handling Guide) | https://csrc.nist.gov/ | unverified | hoofd-URL; zoek op SP 800-61 voor de actuele revisie
source: AVG (Verordening (EU) 2016/679), artikel 33 | https://eur-lex.europa.eu/eli/reg/2016/679/oj | official | 2026-12
---

## Doel

Een gestructureerde aanpak voor beveiligingsincidenten, zodat schade beperkt blijft, bewijs behouden blijft en de organisatie ervan leert. NIST SP 800-61 beschrijft hetzelfde werk in vier hoofdfasen; hier staan de zes fasen die in de praktijk vaak gebruikt worden, waarbij containment, eradication en recovery apart zijn genoemd.

## De fasen

| Fase | Doel | Concrete acties |
|---|---|---|
| 1. Voorbereiden | Klaarstaan vóór er iets gebeurt | Incidentplan, contactlijst, rollen, logging aan, back-ups getest, tooling klaar |
| 2. Detecteren en analyseren | Vaststellen of het een incident is en hoe ernstig | Melding registreren, indicatoren verzamelen, ernst en scope bepalen, tijdlijn starten |
| 3. Containment | Verdere schade stoppen | Systeem isoleren, accounts blokkeren, kwaadaardige domeinen blokkeren |
| 4. Eradication | De oorzaak wegnemen | Malware verwijderen, kwetsbaarheid patchen, gestolen inloggegevens vervangen |
| 5. Recovery | Terug naar normaal | Herstel uit schone back-up, systemen monitoren, geleidelijk weer in productie |
| 6. Lessen leren | Verbeteren | Terugblik binnen enkele werkdagen, maatregelen en eigenaren vastleggen, plan bijwerken |

## Hoe pak je het aan?

1. Registreer het incident meteen: tijdstip, melder, symptomen, getroffen systemen. Houd een tijdlijn bij met tijdstippen en tijdzone.
2. Bepaal de ernst: gaat het om persoonsgegevens, productiesystemen of beheerdersaccounts?
3. Escaleer volgens het plan en informeer de verantwoordelijken (security officer, management, eventueel de functionaris gegevensbescherming).
4. Kies containment die bij het risico past. Een computer van het netwerk afkoppelen is meestal beter dan uitzetten, omdat het geheugen dan bewaard blijft.
5. Verzamel bewijs voordat je opruimt: logbestanden, lijst met processen en verbindingen, schijfkopie indien nodig. Leg vast wie wat heeft gedaan (chain of custody).
6. Verwijder de oorzaak en herstel pas vanuit een bron waarvan je weet dat die schoon is.
7. Sluit het incident formeel en plan de evaluatie.

## Meldplicht

Als persoonsgegevens zijn gelekt, kan er een meldplicht gelden bij de toezichthouder, in beginsel binnen 72 uur nadat de organisatie het datalek heeft ontdekt (artikel 33 AVG). Overleg direct met de functionaris gegevensbescherming of de juridische afdeling; zij beoordelen of melden nodig is.

## Veelvoorkomende fouten

- Direct alles wissen en opnieuw installeren: sporen en de oorzaak gaan verloren, en het incident herhaalt zich.
- Geen tijdlijn bijhouden, waardoor later onduidelijk is wat wanneer gebeurde.
- Containment te laat uit angst voor onderbreking van het werk.
- Herstellen vanuit een back-up die al besmet was.
- Geen evaluatie, dus dezelfde fout kan opnieuw optreden.

## Controle achteraf

- Is het incident gesloten met oorzaak, impact, genomen maatregelen en verbeteracties met eigenaar en datum?
- Is het incidentplan of de monitoring aangepast op wat is geleerd?

> [!VERIFIEER] De bronvermelding naar NIST verwijst naar de hoofdsite. Zoek op SP 800-61 voor de actuele revisie en controleer de fasenamen daar. Termijnen en meldkanalen voor datalekken verschillen per organisatie en sector.

---
id: hardening-checklist-windows-linux
title: Hardening-checklist voor Windows en Linux
category: security
subcategory: Hardening
description: Controlelijst met leescommando's om een Windows-client of Linux-server na installatie te toetsen op basisbeveiliging, met de belangrijkste wijzigingen erbij.
kind: reference
platform: Windows 10/11 en Linux (Debian/Ubuntu)
version: Windows 10 22H2, Windows 11 23H2+; Ubuntu LTS en Debian stable. Controleer namen van opties per versie
difficulty: gemiddeld
tech: [PowerShell, Bash, Windows Defender, BitLocker, ufw, SMB]
tags: [hardening, checklist, baseline, beveiligingsinstellingen, bitlocker, defender, smb1, rdp, nla, ufw, suid, sudo, lokale beheerder, guest account, updates, audit, cis, securityscan]
wp: [P2-K2-W1, B1-K1-W3, B1-K2-W1]
related: [windows-firewall-regels, ssh-hardening, patchmanagement-procedure, cia-triad-least-privilege, mfa-authenticatie]
rights: Meeste leesopdrachten kunnen als gewone gebruiker; BitLocker, Defender-status en root-bestanden vragen Administrator of sudo
status: practice
source: Get-MpComputerStatus | https://learn.microsoft.com/en-us/powershell/module/defender/get-mpcomputerstatus | official | 2026-12
source: manage-bde status | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/manage-bde-status | official | 2026-12
source: Get-SmbServerConfiguration | https://learn.microsoft.com/en-us/powershell/module/smbshare/get-smbserverconfiguration | official | 2026-12
---

## Doel

Een korte, herhaalbare controle van de basis. Hardening is geen eenmalige taak: voer de checklist uit na installatie, na grote wijzigingen en periodiek.

## Windows-client

| Controle | Vraag |
|---|---|
| Updates | Zijn Windows en applicaties bijgewerkt? |
| Antivirus | Staat realtime-beveiliging aan en zijn de definities recent? |
| Versleuteling | Is de systeemschijf met BitLocker beveiligd? |
| Firewall | Staan alle drie de profielen aan? |
| Accounts | Dagelijks werken met een standaardaccount; Guest uit; geen onnodige lokale beheerders |
| Protocollen | SMBv1 uitgeschakeld; RDP alleen met Network Level Authentication |

Antivirusstatus:

```powershell safe admin
Get-MpComputerStatus | Select-Object AntivirusEnabled, RealTimeProtectionEnabled, AntivirusSignatureLastUpdated
```

BitLocker-status van alle volumes:

```cmd safe admin
manage-bde -status
```

SMBv1 en lokale accounts:

```powershell safe admin
Get-SmbServerConfiguration | Select-Object EnableSMB1Protocol
Get-LocalUser | Select-Object Name, Enabled
```

Staat NLA voor RDP aan (waarde 1 = aan)?

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp" -Name UserAuthentication
```

SMBv1 uitschakelen als dat nog aanstaat (test eerst of oude apparaten ervan afhangen):

```powershell change admin
Set-SmbServerConfiguration -EnableSMB1Protocol $false -Force
```

## Linux-server

| Controle | Vraag |
|---|---|
| Updates | Zijn pakketten bijgewerkt en staan automatische beveiligingsupdates aan? |
| Diensten | Draaien alleen noodzakelijke diensten en luisteren alleen verwachte poorten? |
| Toegang | Root-login via SSH uit, sleutels in plaats van wachtwoorden |
| Firewall | Alleen benodigde poorten open |
| Accounts | Geen extra accounts met UID 0, geen accounts zonder wachtwoordcontrole |
| Bestanden | Overzicht van SUID-bestanden bekend |

```bash safe
apt list --upgradable
systemctl list-unit-files --state=enabled
awk -F: '($3 == 0) {print $1}' /etc/passwd
find / -xdev -perm -4000 -type f 2>/dev/null
```

Poorten en firewall (Ubuntu met ufw):

```bash safe admin
sudo ss -tulpn
sudo ufw status verbose
```

## Verwachte uitvoer

```text output
AntivirusEnabled RealTimeProtectionEnabled AntivirusSignatureLastUpdated
---------------- ------------------------- -----------------------------
            True                      True 30-11-2026 08:12:45
```

De `awk`-opdracht voor UID 0 hoort alleen `root` te tonen.

## Veelvoorkomende fouten

- Hardening toepassen op productie zonder test: een gesloten poort of uitgeschakeld protocol raakt een bedrijfsapplicatie.
- Alleen de instelling controleren, niet het resultaat: test ook echt dat een verboden actie mislukt.
- Een server hardenen maar de beheerinterface (iLO, iDRAC, hypervisor) vergeten.
- `Get-MpComputerStatus` werkt niet als een andere antivirus Defender heeft overgenomen; dan staat de status in dat product.

## Controle achteraf

Leg de uitvoer van de checklist vast als nulmeting met datum, en vergelijk bij de volgende controle. Afwijkingen zijn bevindingen met een eigenaar en deadline.

> [!VERIFIEER] Voor een formele baseline zijn er aparte benchmarks van externe organisaties. Haal de actuele versie en nummering daar zelf op; deze checklist is een praktische basis, geen certificeerbare standaard.

> [!WAARSCHUWING] Pas nooit ongetest `Set-SmbServerConfiguration`, firewallwijzigingen of sshd-wijzigingen toe op een server waar je alleen via het netwerk bij kunt.

---
id: phishingincident-procedure
title: Phishingincident afhandelen
category: security
subcategory: Incidentrespons
description: Stappenplan voor een gemelde phishingmail, van beoordelen en headers nalezen tot accountherstel, mailboxregels controleren en gebruikers informeren.
kind: procedure
platform: Microsoft 365 / Exchange Online en algemeen; Windows PowerShell
version: Exchange Online PowerShell-module; opdrachten en portalnamen in Microsoft 365 veranderen regelmatig, controleer ze in je tenant
difficulty: gemiddeld
tech: [Exchange Online, PowerShell, SPF, DKIM, DMARC]
tags: [phishing, phishingmail, spoofing, mailheaders, spf, dkim, dmarc, inboxregel, mailbox rule, forwarding, wachtwoord reset, sessies intrekken, bec, credential harvesting, melden, awareness]
wp: [P2-K2-W2, B1-K1-W1, B1-K1-W2]
related: [incidentrespons-fasen, mfa-authenticatie, verdachte-processen-netwerkverbindingen, hardening-checklist-windows-linux]
rights: Servicedesk voor intake; Exchange- en identiteitsbeheerder voor mailboxcontrole en accountherstel
status: practice
source: Get-InboxRule | https://learn.microsoft.com/en-us/powershell/module/exchange/get-inboxrule | official | 2026-12
source: DMARC (RFC 7489) | https://www.rfc-editor.org/rfc/rfc7489 | official | 2026-12
---

## Doel

Een gemelde verdachte mail snel beoordelen, bepalen of iemand is gedupeerd, en de gevolgen beperken.

## Wanneer gebruik je dit?

Een gebruiker meldt een verdachte mail, of een filter slaat aan op een mail die al in meerdere mailboxen is afgeleverd.

## Procedure

1. **Intake.** Vraag de melder: heeft u op de link of bijlage geklikt? Heeft u gegevens ingevuld of een bestand geopend? Noteer tijdstip, afzender en onderwerp. Laat de melder de mail doorsturen als bijlage, niet als gewone doorgestuurde mail, zodat de headers behouden blijven.
2. **Beoordelen.** Bekijk afzenderadres tegenover de weergegeven naam, de echte linkbestemming (zweef over de link zonder te klikken) en de bijlage. Lees in de headers de velden `Return-Path`, `Received` en `Authentication-Results` (resultaat van SPF, DKIM en DMARC).
3. **Heeft de gebruiker niets gedaan?** Verwijder de mail uit de mailbox van de melder, blokkeer afzender en domein, en ga naar stap 8.
4. **Heeft de gebruiker op de link geklikt of iets ingevuld?** Behandel het account als gecompromitteerd en ga door met stap 5.
5. **Account veiligstellen.** Reset het wachtwoord, trek actieve sessies en tokens in en controleer of de MFA-methoden nog van de gebruiker zijn. Verwijder onbekende MFA-methoden.
6. **Mailbox controleren.** Zoek naar regels die mail doorsturen of verwijderen en naar doorstuuradressen (zie commando's).
7. **Omvang bepalen.** Zoek op afzender en onderwerp in de mailboxen van anderen en verwijder de mail daar. Controleer in de aanmeldlogs of het account na het klikmoment vanaf een ongebruikelijke locatie is gebruikt.
8. **Communiceren.** Informeer de melder en, bij een brede campagne, alle medewerkers met een korte waarschuwing en een voorbeeld.
9. **Afsluiten.** Documenteer in het incident, voeg mailheaders toe en noteer verbeteringen (extra filterregel, awareness, MFA).

## Commando's

Mailboxregels van het getroffen account uitlezen (Exchange Online PowerShell, na verbinding met `Connect-ExchangeOnline`):

```powershell safe
Get-InboxRule -Mailbox jan.jansen@voorbeeld.nl | Select-Object Name, Enabled, ForwardTo, RedirectTo, DeleteMessage
```

Doorsturen op mailboxniveau:

```powershell safe
Get-Mailbox -Identity jan.jansen@voorbeeld.nl | Select-Object ForwardingAddress, ForwardingSmtpAddress, DeliverToMailboxAndForward
```

## Verwachte uitvoer

Een normaal account heeft geen regels, of alleen bekende regels van de gebruiker. Een regel die alle mail doorstuurt naar een extern adres, of mail met woorden als "factuur" of "betaling" verwijdert of verplaatst, is een sterk teken van een overgenomen account.

## Veelvoorkomende fouten

- De mail alleen bij de melder verwijderen en niet bij de anderen die dezelfde mail kregen.
- Het wachtwoord resetten maar de sessies niet intrekken: de aanvaller blijft ingelogd.
- Vergeten de mailboxregels te controleren; aanvallers laten die achter voor latere toegang.
- De melder veroordelen. Wie bang is voor een uitbrander, meldt de volgende keer niet.

## Controle achteraf

- Controleer 24 uur en een week later of er nieuwe verdachte aanmeldingen of regels zijn.
- Controleer dat de gebruiker MFA heeft en dat alleen eigen methoden geregistreerd staan.

> [!VERIFIEER] Het intrekken van sessies (bijvoorbeeld met een Microsoft Graph PowerShell-opdracht of via het beheerportaal) en het opsporen en verwijderen van mail over mailboxen heen verschillen per licentie en tenant. Controleer de actuele opdrachtnamen en vereiste rollen in de Microsoft-documentatie voordat je ze gebruikt.

> [!WAARSCHUWING] Open verdachte bijlagen of links niet op een productiemachine. Is persoonsgegevens-impact mogelijk, escaleer dan naar de functionaris gegevensbescherming (zie incidentrespons-fasen voor de meldplicht).

---
id: patchmanagement-procedure
title: Patchmanagement voor Windows en Linux
category: security
subcategory: Patchmanagement
description: Een vaste procedure voor het bijhouden van updates, met apt, unattended-upgrades, Get-HotFix en winget upgrade, inclusief test, uitrol en terugdraaien.
kind: procedure
platform: Windows 10/11, Windows Server, Debian/Ubuntu
version: Windows 10 22H2, Windows 11 23H2+; Debian stable en Ubuntu LTS. winget vereist de App Installer-component
difficulty: gemiddeld
tech: [PowerShell, winget, apt, unattended-upgrades, Bash]
tags: [patchmanagement, patchen, updates, apt update, apt upgrade, unattended-upgrades, get-hotfix, winget upgrade, kb, kwetsbaarheid, reboot required, onderhoudsvenster, testgroep, rollback, beveiligingsupdates]
wp: [P2-K2-W1, B1-K3-W2, B1-K2-W2]
related: [hardening-checklist-windows-linux, ssh-hardening, wijzigingsbeheer-rfc-sjabloon, incidentrespons-fasen, linux-apt-pakketbeheer, winget-softwarebeheer]
rights: Windows: Administrator voor installeren; Linux: root of sudo
status: official
source: Get-HotFix | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-hotfix | official | 2026-12
source: winget upgrade | https://learn.microsoft.com/en-us/windows/package-manager/winget/upgrade | official | 2026-12
source: UnattendedUpgrades (Debian Wiki) | https://wiki.debian.org/UnattendedUpgrades | official | 2026-12
source: apt(8) | https://manpages.debian.org/bookworm/apt/apt.8.en.html | official | 2026-12
---

## Doel

Bekende kwetsbaarheden snel en beheerst dichten, zonder dat een update de productie onverwacht onderuit haalt.

## Procedure

1. **Inventariseren.** Weet welke systemen er zijn en welke versie ze draaien (zie serverinventarisatie).
2. **Beoordelen.** Bepaal per update de urgentie: wordt de kwetsbaarheid actief misbruikt, is het systeem bereikbaar vanaf internet?
3. **Testen.** Installeer eerst op een testsysteem of kleine pilotgroep.
4. **Back-up of snapshot.** Zorg dat terugdraaien mogelijk is.
5. **Uitrollen.** Gebruik een onderhoudsvenster en meld het vooraf.
6. **Controleren.** Controleer of de dienst werkt en of een herstart nodig was.
7. **Vastleggen.** Noteer wat wanneer is geïnstalleerd; voor grotere wijzigingen volgt dat uit het wijzigingsbeheer.

## Commando's Linux (Debian/Ubuntu)

Beschikbare updates bekijken (geen wijziging):

```bash safe
apt list --upgradable
```

Updates installeren:

```bash change admin
sudo apt update
sudo apt upgrade
```

Is er een herstart nodig? Dit bestand bestaat dan:

```bash safe
test -f /var/run/reboot-required && echo "herstart nodig"
```

Automatische beveiligingsupdates inschakelen en testen:

```bash change admin
sudo apt install unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
sudo unattended-upgrade --dry-run --debug
```

De instellingen staan in `/etc/apt/apt.conf.d/50unattended-upgrades` en `/etc/apt/apt.conf.d/20auto-upgrades`; de logs in `/var/log/unattended-upgrades/`.

## Commando's Windows

Geïnstalleerde updates (let op: `Get-HotFix` toont niet alle updatetypen, het is een aanwijzing, geen volledig overzicht):

```powershell safe
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 10 HotFixID, Description, InstalledOn
```

Is een bepaalde KB aanwezig?

```powershell safe
Get-HotFix -Id KB5034441
```

Applicaties bijwerken met winget:

```powershell safe
winget upgrade
```

```powershell change
winget upgrade --id Mozilla.Firefox
winget upgrade --all
```

## Parameters

| Opdracht of optie | Betekenis |
|---|---|
| `apt list --upgradable` | Toont pakketten met een nieuwere versie |
| `unattended-upgrade --dry-run` | Simuleert de automatische installatie zonder wijziging |
| `Get-HotFix -Id` | Zoekt één KB-nummer |
| `winget upgrade --id` | Werkt één pakket bij op basis van de id |
| `winget upgrade --all` | Werkt alles bij wat winget kan bijwerken |

## Verwachte uitvoer

```text output
Naam            Id               Versie   Beschikbaar
-----------------------------------------------------
Mozilla Firefox Mozilla.Firefox  130.0    132.0
1 upgrades beschikbaar.
```

Dit is een illustratie: kolommen, taal en versienummers verschillen per winget-versie en pakket.

## Veelvoorkomende fouten

- `E: Could not get lock /var/lib/dpkg/lock-frontend`: een ander apt- of updateproces draait nog; wacht even in plaats van het lockbestand te verwijderen.
- `Get-HotFix` geeft niets terug terwijl Windows wel is bijgewerkt: niet alle updates verschijnen hier.
- `winget upgrade` toont pakketten zonder versie of bron; voor die pakketten is automatisch bijwerken niet altijd mogelijk.
- Updates installeren zonder terugdraaiplan op een kritische server.

## Controle achteraf

1. Draait de dienst na de update en na de herstart?
2. Staan er nog onverwachte updates open? Controleer met `apt list --upgradable` of `winget upgrade`.
3. Is de nieuwe status vastgelegd in de inventaris?

> [!WAARSCHUWING] `winget upgrade --all` en `apt upgrade` wijzigen veel tegelijk. Gebruik ze op kritische systemen alleen na test en binnen een onderhoudsvenster.

> [!VERIFIEER] Het KB-nummer in het voorbeeld is illustratief. Controleer op welke systemen een bepaalde update relevant is voordat je ernaar zoekt.

---
id: ip-adresplan-sjabloon
title: IP-adresplan, sjabloon met VLAN's en subnetten
category: ontwerp
subcategory: Netwerkontwerp
description: Invulbaar sjabloon voor een IP-adresplan met VLAN's, subnetten, gateways en DHCP-bereiken, met een kloppend rekenvoorbeeld voor een kantoornetwerk.
kind: template
platform: Platformonafhankelijk
version: IPv4; private adresruimte volgens RFC 1918
difficulty: beginner
tech: [IPv4, VLAN, DHCP, Subnetting]
tags: [ip-plan, ipadresplan, adresplan, subnet, vlan, gateway, dhcp-bereik, statisch, netwerkdocumentatie, 10.0.0.0/8, rfc1918, ipam, sjabloon, template, subnetmasker, prefix]
wp: [P2-K1-W1, B1-K2-W1]
related: [vlan-subnetplan-vlsm, requirements-verzamelen, serverinventarisatie-sjabloon, implementatie-testplan-sjabloon, subnetting-cidr, ip-bereiken-rfc1918-apipa-loopback]
rights: Geen verhoogde rechten nodig
status: general
source: RFC 1918 Address Allocation for Private Internets | https://www.rfc-editor.org/rfc/rfc1918 | official | 2026-12
source: RFC 4632 CIDR | https://www.rfc-editor.org/rfc/rfc4632 | official | 2026-12
---

## Doel

Eén plek waar staat welk subnet bij welk VLAN hoort, welk adres de gateway heeft en welk deel dynamisch of statisch wordt uitgegeven. Een goed adresplan voorkomt dubbele adressen en maakt uitbreiden eenvoudig.

## Wanneer gebruik je dit?

Bij het ontwerpen van een nieuw netwerk, bij het toevoegen van een VLAN of bij het overnemen van een bestaande omgeving die nog niet is gedocumenteerd.

## Ontwerpkeuzes

- Gebruik de privéadresruimte uit RFC 1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`).
- Koppel het derde octet aan het VLAN-nummer (VLAN 20 = `10.10.20.0/24`): dat leest direct en voorkomt fouten.
- Houd gaten vrij tussen blokken voor groei. Een ruim bereik kost niets.
- Gateway altijd op hetzelfde adres in elk subnet, bijvoorbeeld `.1`.
- Reserveer een deel voor statische apparaten (printers, switches) en geef de rest via DHCP uit.

## Sjabloon met voorbeeldwaarden

Organisatie: Voorbeeld BV. Basisblok: `10.10.0.0/16`, elk VLAN een `/24` (subnetmasker `255.255.255.0`).

| VLAN | Naam | Subnet | Gateway | Bruikbaar bereik | Broadcast | Uitgifte |
|---|---|---|---|---|---|---|
| 10 | Beheer | 10.10.10.0/24 | 10.10.10.1 | .2 t/m .254 | 10.10.10.255 | Statisch |
| 20 | Servers | 10.10.20.0/24 | 10.10.20.1 | .2 t/m .254 | 10.10.20.255 | Statisch |
| 30 | Medewerkers | 10.10.30.0/24 | 10.10.30.1 | .2 t/m .254 | 10.10.30.255 | Statisch .2-.49, DHCP .50-.250 |
| 40 | Gasten | 10.10.40.0/24 | 10.10.40.1 | .2 t/m .254 | 10.10.40.255 | DHCP .10-.250 |
| 50 | Telefonie | 10.10.50.0/24 | 10.10.50.1 | .2 t/m .254 | 10.10.50.255 | DHCP .10-.250 |

Aanvullende kolommen die je kunt toevoegen: DNS-servers, DHCP-server of relay, ACL of firewallzone, eigenaar, opmerkingen.

## Rekenvoorbeeld

Aantal adressen in een subnet = 2 tot de macht (32 min prefix). Bruikbare hosts = dat aantal min 2 (netwerkadres en broadcast).

| Prefix | Subnetmasker | Adressen | Bruikbare hosts |
|---|---|---|---|
| /24 | 255.255.255.0 | 256 | 254 |
| /25 | 255.255.255.128 | 128 | 126 |
| /26 | 255.255.255.192 | 64 | 62 |
| /27 | 255.255.255.224 | 32 | 30 |
| /28 | 255.255.255.240 | 16 | 14 |
| /30 | 255.255.255.252 | 4 | 2 |

Voorbeeld: een afdeling heeft 40 apparaten en verwacht 20% groei. 40 × 1,2 = 48 apparaten, plus gateway = 49 adressen. Een `/26` heeft 62 bruikbare adressen en past; een `/27` heeft er 30 en is te klein. Gekozen: `/26`, bijvoorbeeld `10.10.60.0/26` met bruikbaar bereik `10.10.60.1` t/m `10.10.60.62` en broadcast `10.10.60.63`.

## Controle van het plan

1. Overlappen er subnetten? Zet ze op volgorde en controleer dat het einde van het ene vóór het begin van het volgende ligt.
2. Valt elk gateway-adres binnen het bruikbare bereik van zijn eigen subnet?
3. Past het DHCP-bereik binnen het subnet en botst het niet met statische adressen?
4. Is er per subnet minstens 20% ruimte over?

Op een client controleer je na uitrol of de configuratie klopt:

```powershell safe
Get-NetIPAddress -AddressFamily IPv4 | Select-Object InterfaceAlias, IPAddress, PrefixLength
```

## Veelvoorkomende fouten

- Twee VLAN's met hetzelfde subnet of een subnet dat overlapt met het VPN-bereik of het thuisnetwerk van medewerkers (vaak `192.168.0.0/24` of `192.168.1.0/24`). Kies bij thuiswerken een ongebruikelijk bereik zoals in `10.x`.
- Het subnet te krap kiezen en later opnieuw moeten adresseren.
- Het plan niet bijhouden: een document dat een jaar oud is en niet klopt, is erger dan geen document.

> [!TIP] Houd het adresplan onder versiebeheer of in een IPAM-tool, en leg bij elke netwerkwijziging vast wie het plan heeft bijgewerkt.

---
id: vlan-subnetplan-vlsm
title: VLAN- en subnetplan met VLSM
category: ontwerp
subcategory: Netwerkontwerp
description: Uit één adresblok subnetten van verschillende grootte afleiden met VLSM, met uitgewerkt voorbeeld en bijbehorende Cisco-configuratie voor VLAN's en poorten.
kind: procedure
platform: Platformonafhankelijk; configuratievoorbeelden voor Cisco IOS
version: IPv4; Cisco IOS-syntax kan per apparaat en versie verschillen
difficulty: gemiddeld
tech: [VLSM, Subnetting, VLAN, Cisco, IPv4]
tags: [vlsm, subnetting, subnetten berekenen, variabele subnetmasker, vlan, trunk, access port, cisco, switchport, svi, intervlan routing, 802.1q, hosts per subnet, adresblok]
wp: [P2-K1-W1, B1-K2-W1]
related: [ip-adresplan-sjabloon, implementatie-testplan-sjabloon, capaciteitsplanning, subnetting-cidr, vlan-trunking-cisco-ios, cisco-ios-switch-basis]
rights: Ontwerp: geen; configureren op een switch: privileged EXEC met configuratiemodus
status: practice
source: RFC 4632 CIDR | https://www.rfc-editor.org/rfc/rfc4632 | official | 2026-12
---

## Doel

Een adresblok zo verdelen dat elk netwerk net genoeg adressen krijgt, in plaats van overal dezelfde subnetgrootte te gebruiken. Dat heet VLSM (variable length subnet masking).

## Aanpak

1. Bepaal per netwerk het aantal benodigde hosts, inclusief groei en gateway.
2. Zoek per netwerk de kleinste blokgrootte (macht van 2) die minstens hosts + 2 adressen biedt.
3. Sorteer van groot naar klein.
4. Wijs de blokken achter elkaar toe, beginnend bij het begin van het adresblok. Elk blok moet beginnen op een veelvoud van zijn eigen grootte.
5. Controleer dat er geen overlap is en noteer wat er over is.

## Uitgewerkt voorbeeld

Adresblok: `192.168.10.0/24` (256 adressen). Benodigd:

| Netwerk | Hosts nodig | Blok | Prefix | Mask |
|---|---|---|---|---|
| Medewerkers | 100 | 128 | /25 | 255.255.255.128 |
| Servers | 50 | 64 | /26 | 255.255.255.192 |
| Gasten | 25 | 32 | /27 | 255.255.255.224 |
| Beheer | 10 | 16 | /28 | 255.255.255.240 |
| Koppelnet naar router | 2 | 4 | /30 | 255.255.255.252 |

Resultaat van de toewijzing:

| Netwerk | Netwerkadres | Bruikbaar bereik | Broadcast |
|---|---|---|---|
| Medewerkers | 192.168.10.0/25 | .1 t/m .126 | 192.168.10.127 |
| Servers | 192.168.10.128/26 | .129 t/m .190 | 192.168.10.191 |
| Gasten | 192.168.10.192/27 | .193 t/m .222 | 192.168.10.223 |
| Beheer | 192.168.10.224/28 | .225 t/m .238 | 192.168.10.239 |
| Koppelnet | 192.168.10.240/30 | .241 en .242 | 192.168.10.243 |

Gebruikt: 128 + 64 + 32 + 16 + 4 = 244 adressen. Vrij: 256 − 244 = 12 adressen, van `192.168.10.244` t/m `192.168.10.255`. Elk blok begint op een veelvoud van zijn grootte (0, 128, 192, 224, 240), dus er is geen overlap.

> [!WAARSCHUWING] Bij 100 hosts met een `/25` (126 bruikbaar) is er nog maar 26 procent ruimte voor groei. Als meer groei verwacht wordt, kies dan een ruimer adresblok.

## Cisco-configuratie

VLAN aanmaken, een access-poort toewijzen en een gateway (SVI) op een layer-3 switch instellen:

```cisco change admin
configure terminal
vlan 20
 name SRV
 exit
interface gigabitethernet0/5
 switchport mode access
 switchport access vlan 20
 exit
interface vlan 20
 ip address 10.10.20.1 255.255.255.0
 no shutdown
 end
```

Controleren en opslaan:

```cisco safe
show vlan brief
show ip interface brief
```

```cisco change admin
copy running-config startup-config
```

## Veelvoorkomende fouten

- Een blok starten op een adres dat niet bij zijn grootte past (bijvoorbeeld een `/26` op `.100`): dat is geen geldig netwerkadres.
- Vergeten dat het eerste en laatste adres van een blok niet voor hosts bruikbaar zijn.
- VLAN wel aangemaakt maar de poort staat nog in VLAN 1.
- Op een trunk het VLAN niet toegestaan: controleer de `allowed vlan`-lijst aan beide kanten.

## Controle achteraf

1. `show vlan brief` toont het VLAN met de juiste poort.
2. Een client in het VLAN krijgt een adres uit het juiste bereik en kan de gateway pingen.
3. Verkeer tussen VLAN's loopt alleen zoals het ontwerp toestaat (ACL of firewallregels).

> [!VERIFIEER] Op oudere Catalyst-switches moet voor het instellen van een trunk eerst de inkapseling worden gekozen (`switchport trunk encapsulation dot1q`); op nieuwere apparaten is dat niet beschikbaar. Controleer de syntax op je eigen apparaat.

---
id: requirements-verzamelen
title: Requirements verzamelen voor een IT-ontwerp
category: ontwerp
subcategory: Analyse
description: Checklist met vragen en indeling in functionele en niet-functionele eisen, geprioriteerd met MoSCoW, als basis voor een ontwerp of offerte.
kind: template
platform: Platformonafhankelijk
version: Methodisch; geen versieafhankelijkheid
difficulty: beginner
tech: [Requirements]
tags: [requirements, eisen, wensen, requirementsanalyse, moscow, functionele eisen, niet-functionele eisen, intake, klantgesprek, ontwerp, acceptatiecriteria, smart, checklist, stakeholders]
wp: [P2-K1-W1, B1-K3-W1]
related: [implementatie-testplan-sjabloon, technische-risicoanalyse, capaciteitsplanning, ip-adresplan-sjabloon]
rights: Geen verhoogde rechten nodig
status: general
source: RFC 2119, Key words for use in RFCs | https://www.rfc-editor.org/rfc/rfc2119 | official | 2026-12
---

## Doel

Vaststellen wat de opdrachtgever echt nodig heeft voordat je iets ontwerpt of bestelt. Slecht gevangen eisen zijn de grootste oorzaak van herwerk.

## Wanneer gebruik je dit?

Aan het begin van een project (nieuw netwerk, serverrenovatie, migratie) en bij elke grote wijziging van de vraag.

## Aanpak

1. Bepaal wie de stakeholders zijn: opdrachtgever, gebruikers, beheerders, security, leveranciers.
2. Interview hen met de vragenlijst hieronder en noteer letterlijk wat er gezegd wordt.
3. Splits wensen in eisen en formuleer elk meetbaar.
4. Prioriteer met MoSCoW.
5. Laat de opdrachtgever de lijst schriftelijk bevestigen en leg wijzigingen vast.

## Vragenlijst

**Functioneel**
- Welke taken moeten gebruikers kunnen uitvoeren? Welke applicaties zijn nodig?
- Hoeveel gebruikers zijn er nu en over drie jaar? Hoeveel tegelijk?
- Is er koppeling met bestaande systemen nodig?

**Prestaties en capaciteit**
- Hoeveel data is er nu en hoe snel groeit het?
- Welke reactietijd of bandbreedte is acceptabel?

**Beschikbaarheid en herstel**
- Wanneer moet het systeem beschikbaar zijn (kantoortijden, 24/7)?
- Hoeveel dataverlies (RPO) en hoeveel uitvaltijd (RTO) is toelaatbaar?

**Security en compliance**
- Welke gegevens worden verwerkt (persoonsgegevens, bedrijfsgeheimen)? Gelden er wetten of normen?
- Hoe vindt authenticatie plaats? Is MFA vereist?

**Beheer en kosten**
- Wie beheert het systeem na oplevering? Welke kennis is aanwezig?
- Wat is het budget, eenmalig en per jaar? Wat is de deadline?
- Zijn er voorkeuren of beperkingen voor leveranciers of platformen?

## Eisen formuleren

Een goede eis is meetbaar en toetsbaar. Slecht: "Het systeem moet snel zijn." Goed: "Een gebruiker opent het klantdossier binnen 3 seconden bij maximaal 50 gelijktijdige gebruikers."

| MoSCoW | Betekenis | Voorbeeld |
|---|---|---|
| Must | Zonder dit is de oplossing niet bruikbaar | Dagelijkse back-up met een bewaartermijn van 30 dagen |
| Should | Belangrijk, maar er is een tijdelijke omweg mogelijk | Self-service wachtwoordreset |
| Could | Fijn als het past in tijd en budget | Dashboard met gebruikersstatistieken |
| Won't | Nu bewust niet in scope | Koppeling met de oude planningstool |

> [!INFO] RFC 2119 definieert de woorden MUST, SHOULD en MAY voor eisen in technische specificaties. Het geeft een eenduidig gebruik van die woorden, maar de MoSCoW-methode zelf komt uit een ander vakgebied en is geen onderdeel van die RFC.

## Veelvoorkomende fouten

- Oplossingen als eis noteren ("er moet een Cisco-switch komen") in plaats van de behoefte ("24 poorten PoE, minimaal 1 Gbit/s").
- Alleen met de opdrachtgever praten en niet met de eindgebruikers en beheerders.
- Impliciete eisen (back-up, monitoring, beveiliging) vergeten omdat niemand erom vraagt.

## Controle achteraf

- Heeft elke eis een eigenaar, een prioriteit en een manier om te toetsen?
- Zijn de eisen bevestigd door de opdrachtgever, met datum?

---
id: serverinventarisatie-sjabloon
title: Serverinventarisatie, sjabloon en gegevens verzamelen
category: ontwerp
subcategory: Documentatie
description: Sjabloon met de velden voor een serverinventaris, plus commando's om hardware, besturingssysteem, schijven en netwerk op Windows en Linux uit te lezen.
kind: template
platform: Windows Server en Linux
version: Windows Server 2016 en hoger met PowerShell 5.1; moderne Linux-distributies met systemd
difficulty: beginner
tech: [PowerShell, Bash, CIM, systemd]
tags: [inventarisatie, serverinventaris, cmdb, asset, serverlijst, documentatie, get-ciminstance, hostnamectl, lsblk, df, free, ip, hardware, overdracht, sjabloon, template]
wp: [P2-K1-W1, B1-K2-W2]
related: [beheerhandleiding-overdracht-checklist, patchmanagement-procedure, capaciteitsplanning, ip-adresplan-sjabloon, systeeminformatie-drivers, windows-server-rollen-installeren]
rights: Lezen: gewone gebruiker volstaat op de meeste opdrachten; sommige hardwaredetails vragen Administrator of root
status: practice
source: Get-CimInstance | https://learn.microsoft.com/en-us/powershell/module/cimcmdlets/get-ciminstance | official | 2026-12
source: hostnamectl | https://www.freedesktop.org/software/systemd/man/latest/hostnamectl.html | official | 2026-12
---

## Doel

Een complete lijst van alle servers met de gegevens die je nodig hebt voor beheer, patchen, back-up en incidenten.

## Sjabloon

| Veld | Voorbeeld |
|---|---|
| Hostnaam | srv-fs01 |
| Rol | Bestandsserver |
| Omgeving | Productie |
| Locatie | VM op cluster HV01 |
| IP-adres en VLAN | 10.10.20.15, VLAN 20 |
| Besturingssysteem en versie | Windows Server 2022 |
| CPU, RAM | 4 vCPU, 16 GB |
| Schijven | C: 80 GB, D: 500 GB |
| Applicaties en rollen | SMB-shares, DFS |
| Eigenaar en beheerder | Afdeling Financiën, beheerteam |
| Back-up | Dagelijks 22:00, bewaartermijn 30 dagen |
| Onderhoudsvenster | Zondag 06:00-08:00 |
| Support en garantie | Contract tot 2028-06-30 |
| Kritiek niveau | Hoog |
| Opmerkingen | Afhankelijk van DC01 en DC02 |

## Gegevens verzamelen: Windows

Besturingssysteem, geheugen en fabrikant:

```powershell safe
Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, LastBootUpTime
Get-CimInstance Win32_ComputerSystem | Select-Object Manufacturer, Model, TotalPhysicalMemory
```

Schijven en vrije ruimte (vaste schijven):

```powershell safe
Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3" | Select-Object DeviceID, @{n='GrootteGB';e={[math]::Round($_.Size/1GB,1)}}, @{n='VrijGB';e={[math]::Round($_.FreeSpace/1GB,1)}}
```

IP-configuratie:

```powershell safe
Get-NetIPAddress -AddressFamily IPv4 | Select-Object InterfaceAlias, IPAddress, PrefixLength
```

## Gegevens verzamelen: Linux

```bash safe
hostnamectl
lscpu
free -h
lsblk
df -h
ip -br address
```

## Verwachte uitvoer

```text output
Caption                                   Version    LastBootUpTime
-------                                   -------    --------------
Microsoft Windows Server 2022 Standard    10.0.20348 25-11-2026 06:03:12
```

## Veelvoorkomende fouten

- Een inventaris die eenmalig is gemaakt en niet wordt bijgehouden. Koppel bijwerken aan het wijzigingsproces: geen wijziging zonder aanpassing in de inventaris.
- Alleen technische velden vullen; zonder eigenaar en kritiek niveau weet je niet wie je moet bellen of wat eerst terug moet.
- Wachtwoorden of sleutels in de inventaris opnemen. Verwijs naar de wachtwoordkluis.

## Controle achteraf

- Controleer steekproefsgewijs op drie servers of de vermelde waarden kloppen met de werkelijkheid.
- Is elke server met rol, eigenaar en back-upinformatie gevuld?

> [!TIP] Exporteer de Windows-uitvoer naar CSV met `Export-Csv` en importeer die in je inventarisatiesysteem; handmatig typen geeft fouten.

---
id: backup-herstelprocedure
title: Back-up- en herstelprocedure met 3-2-1, RPO en RTO
category: ontwerp
subcategory: Continuiteit
description: Back-upstrategie opzetten volgens 3-2-1, RPO en RTO vertalen naar frequentie en herstelplan, en een restore-test uitvoeren met voorbeelden voor Windows en Linux.
kind: procedure
platform: Windows Server en Linux
version: Windows Server met Windows Server Backup (wbadmin); GNU tar en rsync op Linux
difficulty: gemiddeld
tech: [wbadmin, tar, rsync, PowerShell, Bash]
tags: [back-up, backup, restore, herstel, 3-2-1, rpo, rto, restore-test, bewaartermijn, retentie, volledige back-up, incrementeel, differentieel, wbadmin, tar, rsync, ransomware, offsite, immutable]
wp: [P2-K1-W1, B1-K2-W2, B1-K1-W3]
related: [technische-risicoanalyse, capaciteitsplanning, wijzigingsbeheer-rfc-sjabloon, beheerhandleiding-overdracht-checklist, incidentrespons-fasen, windows-server-backup-wbadmin, sql-backup-restore, bash-backup-cron, hyperv-checkpoints]
rights: Administrator of root voor back-up en herstel
status: practice
source: wbadmin get versions | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/wbadmin-get-versions | official | 2026-12
source: GNU tar manual | https://www.gnu.org/software/tar/manual/ | official | 2026-12
---

## Doel

Gegevens zo veilig stellen dat je na een storing of aanval binnen de afgesproken tijd en met acceptabel dataverlies kunt herstellen. Een back-up is pas goed als een herstel is aangetoond.

## De 3-2-1-regel

- **3** kopieën van je data (het origineel plus twee back-ups),
- op **2** verschillende soorten opslag (bijvoorbeeld schijf en tape of cloud),
- met **1** kopie op een andere locatie (offsite).

Veel organisaties voegen toe dat minstens één kopie onveranderbaar (immutable) of offline is, zodat ransomware ook de back-ups niet kan versleutelen, en dat het herstel wordt getest.

## RPO en RTO

| Begrip | Betekenis | Gevolg voor ontwerp |
|---|---|---|
| RPO (recovery point objective) | Maximale hoeveelheid dataverlies, uitgedrukt in tijd | Bepaalt de back-upfrequentie. RPO 24 uur: minstens dagelijks. RPO 1 uur: transactielogboeken of replicatie |
| RTO (recovery time objective) | Maximale tijd tot de dienst weer werkt | Bepaalt de herstelmethode en het hardwareontwerp |

Rekenvoorbeeld herstelduur: 500 GB herstellen over een verbinding die effectief 100 MB/s haalt. 500 GB = 500.000 MB; 500.000 / 100 = 5.000 seconden, ongeveer 83 minuten. Hoort daar een RTO van 4 uur bij, dan blijft er ruim 2,5 uur over voor installatie, controle en overleg. Reken niet met de nominale snelheid van de lijn maar met de gemeten snelheid.

## Procedure

1. Leg per systeem vast: eigenaar, kritiek niveau, RPO en RTO.
2. Kies de methode: volledig, incrementeel (alleen wijzigingen sinds de laatste back-up) of differentieel (wijzigingen sinds de laatste volledige back-up).
3. Stel schema en bewaartermijn in en leg de locaties vast volgens 3-2-1.
4. Beveilig de back-up: aparte inloggegevens, versleuteling, geen schrijfrechten vanaf de productieservers.
5. Bewaak de uitkomst: iemand controleert dagelijks of de back-up is geslaagd.
6. **Test het herstel** minstens elk kwartaal voor een steekproef, en jaarlijks een volledig scenario. Noteer de tijd en vergelijk met de RTO.

## Commando's

Windows Server Backup: beschikbare back-upversies tonen:

```cmd safe admin
wbadmin get versions
```

Linux: een map archiveren, de inhoud controleren en een hash opslaan:

```bash change admin
sudo tar -czf /backup/etc-2026-12-01.tar.gz /etc
```

```bash safe
tar -tzf /backup/etc-2026-12-01.tar.gz | head
sha256sum /backup/etc-2026-12-01.tar.gz
```

Een mapkopie met `rsync`. Voer eerst een droge run uit om te zien wat er zou gebeuren:

```bash safe
rsync -a --dry-run /data/ /backup/data/
```

```bash change
rsync -a /data/ /backup/data/
```

Restore-test naar een aparte map, nooit over de productie heen:

```bash change
mkdir -p /tmp/restoretest
tar -xzf /backup/etc-2026-12-01.tar.gz -C /tmp/restoretest
```

## Parameters

| Optie | Betekenis |
|---|---|
| `tar -c` | Maak een archief |
| `tar -z` | Comprimeer met gzip |
| `tar -f bestand` | Bestandsnaam van het archief |
| `tar -t` | Toon de inhoud zonder uit te pakken |
| `tar -x` en `-C map` | Pak uit naar de opgegeven map |
| `rsync -a` | Archiefmodus: behoud rechten, tijden en structuur |
| `rsync --dry-run` | Toon wat er zou gebeuren zonder te kopiëren |

> [!WAARSCHUWING] Let op het slash-gedrag van rsync: `/data/` kopieert de inhoud, `/data` kopieert de map zelf. Voeg `--delete` alleen toe na een droge run, want het verwijdert bestanden in de bestemming die niet in de bron staan.

## Verwachte uitvoer

`tar -tzf` toont een lijst bestandspaden. `sha256sum` toont een hash gevolgd door de bestandsnaam; bewaar die om later de integriteit te controleren. `wbadmin get versions` toont per beschikbare back-up onder meer het tijdstip en de versie-identificatie.

## Veelvoorkomende fouten

- Back-ups die nooit zijn getest; het herstel blijkt onmogelijk op het moment dat het nodig is.
- Back-up en productie op dezelfde schijf of hetzelfde systeem; bij uitval zijn beide weg.
- Back-upserver is vanuit het domein beschrijfbaar, waardoor ransomware hem ook versleutelt.
- Geen rekening houden met de herstelduur bij grote hoeveelheden data.
- Databases als losse bestanden kopiëren terwijl de database draait; gebruik de back-upmethode van de database.

## Controle achteraf

1. Is de restore-test geslaagd, is de data leesbaar en compleet, en is de gemeten tijd binnen de RTO?
2. Is de back-up gemonitord en bewaard volgens de afgesproken termijn?
3. Staat de procedure bijgewerkt in de beheerdocumentatie?

---
id: wijzigingsbeheer-rfc-sjabloon
title: Wijzigingsbeheer en RFC-sjabloon
category: ontwerp
subcategory: Beheerprocessen
description: Sjabloon voor een Request for Change met impact, planning, testplan en terugdraaiplan, plus een eenvoudige beoordelingsprocedure voor wijzigingen aan IT-systemen.
kind: template
platform: Platformonafhankelijk
version: Procesmatig; terminologie volgt gangbare beheerpraktijk
difficulty: beginner
tech: [Wijzigingsbeheer]
tags: [wijzigingsbeheer, change management, rfc, request for change, cab, standaard wijziging, spoedwijziging, terugdraaiplan, backout, impactanalyse, onderhoudsvenster, goedkeuring, sjabloon, template, itil]
wp: [P2-K1-W1, B1-K2-W2, B1-K3-W2]
related: [implementatie-testplan-sjabloon, technische-risicoanalyse, patchmanagement-procedure, backup-herstelprocedure]
rights: Aanvrager: geen; goedkeuring door de wijzigingsverantwoordelijke of het overleg dat de organisatie heeft ingericht
status: unverified
---

## Doel

Wijzigingen aan productiesystemen beheerst uitvoeren: bekend, beoordeeld, getest, goedgekeurd en terug te draaien. De meeste storingen ontstaan na een wijziging die niemand had verwacht.

> [!VERIFIEER] Dit sjabloon beschrijft een gangbare werkwijze zonder externe bron. Stem de indeling, de rollen en de goedkeuringsgrenzen af op het wijzigingsbeleid van de eigen organisatie.

## Soorten wijzigingen

| Soort | Kenmerk | Aanpak |
|---|---|---|
| Standaard | Vooraf goedgekeurd, laag risico, herhaalbaar (bijvoorbeeld gebruiker aanmaken, maandelijkse patch) | Vastleggen en uitvoeren volgens een vaste procedure |
| Normaal | Planbaar en niet vooraf goedgekeurd | Volledige RFC, beoordeling, planning |
| Spoed | Moet direct, bijvoorbeeld bij storing of actief misbruik | Versnelde goedkeuring door aangewezen persoon, achteraf vastleggen en evalueren |

## RFC-sjabloon

| Veld | Invullen |
|---|---|
| RFC-nummer en datum | Bijvoorbeeld RFC-2026-0142, 2026-12-01 |
| Aanvrager en uitvoerder | Naam, team |
| Korte titel | Firewallregel voor nieuwe intranetapplicatie |
| Beschrijving | Wat verandert er precies, op welke systemen? |
| Reden | Welk probleem of welke behoefte? Verwijzing naar ticket of project |
| Soort | Standaard, normaal of spoed |
| Getroffen systemen en gebruikers | Wie merkt het, hoe lang? |
| Risico en impact | Wat kan fout gaan en met welke gevolgen? (zie technische risicoanalyse) |
| Planning | Start, einde, onderhoudsvenster |
| Uitvoeringsstappen | Genummerd, zo dat een collega ze kan uitvoeren |
| Testplan | Hoe weten we dat het geslaagd is? |
| Terugdraaiplan | Hoe herstellen we de oude situatie, en waarna beslissen we dat? |
| Afhankelijkheden | Andere wijzigingen, leveranciers, goedkeuringen |
| Communicatie | Wie wordt wanneer geïnformeerd? |
| Goedkeuring | Naam, datum, besluit |
| Resultaat | Geslaagd, gedeeltelijk, teruggedraaid, met toelichting |

## Procedure

1. Aanvrager vult de RFC in en bepaalt de soort.
2. Een collega of de wijzigingsverantwoordelijke beoordeelt op volledigheid, risico en conflict met andere wijzigingen.
3. Bij goedkeuring wordt de uitvoering gepland en worden gebruikers geïnformeerd.
4. Vóór uitvoering: back-up of snapshot, bevestiging dat het terugdraaiplan werkt.
5. Uitvoerder voert de stappen uit en noteert tijd, afwijkingen en testresultaten.
6. Bij mislukking wordt teruggedraaid volgens het plan; het besluit daarover valt vooraf bij een genoemde persoon.
7. Afsluiten: resultaat vastleggen, inventaris en documentatie bijwerken, evaluatie bij afwijkingen.

## Veelvoorkomende fouten

- Een terugdraaiplan dat niet getest of niet uitvoerbaar is ("we herstellen de back-up", terwijl dat uren duurt en niet in het venster past).
- Geen duidelijk beslismoment voor terugdraaien, waardoor men uren doorgaat met een mislukte wijziging.
- Spoedwijzigingen als gewoonte gebruiken om het proces te omzeilen.
- Documentatie niet bijwerken na afloop.

## Controle achteraf

- Is het resultaat vastgelegd en is de RFC gesloten?
- Zijn inventaris, adresplan en beheerdocumentatie aangepast?
- Heeft de wijziging storingen veroorzaakt? Zo ja, neem dat mee in de evaluatie.

---
id: technische-risicoanalyse
title: Technische risicoanalyse met kans en impact
category: ontwerp
subcategory: Risicobeheer
description: Risico's beoordelen met een kans-bij-impact-matrix, scores berekenen, maatregelen kiezen en het restrisico vastleggen, met uitgewerkt voorbeeld voor een kleine IT-omgeving.
kind: template
platform: Platformonafhankelijk
version: Methodisch; schalen en grenzen aanpassen aan het beleid van de organisatie
difficulty: gemiddeld
tech: [Risicoanalyse]
tags: [risicoanalyse, risico, kans, impact, risicomatrix, risicoscore, maatregel, restrisico, dreiging, kwetsbaarheid, risicoregister, sjabloon, template, ransomware, single point of failure, bia]
wp: [P2-K1-W1, P2-K2-W1]
related: [cia-triad-least-privilege, backup-herstelprocedure, wijzigingsbeheer-rfc-sjabloon, incidentrespons-fasen, requirements-verzamelen]
rights: Geen verhoogde rechten nodig
status: general
source: OWASP Risk Rating Methodology | https://owasp.org/www-community/OWASP_Risk_Rating_Methodology | general | 2026-12
---

## Doel

Bepalen welke risico's de aandacht en het budget verdienen, zodat je maatregelen op volgorde van belang kunt kiezen.

## Wanneer gebruik je dit?

Bij een nieuw ontwerp, bij een grote wijziging, na een incident en periodiek (bijvoorbeeld jaarlijks) voor de bestaande omgeving.

## Aanpak

1. Maak een lijst van bedrijfsmiddelen (servers, data, diensten, locaties) en bepaal hun belang.
2. Benoem per middel de dreigingen en kwetsbaarheden: wat kan er gebeuren en waardoor?
3. Beoordeel de **kans** (1 tot 5) en de **impact** (1 tot 5).
4. Bereken de score: kans × impact.
5. Rangschik, kies een aanpak per risico (verminderen, overdragen, vermijden, accepteren) en leg een eigenaar en deadline vast.
6. Beoordeel het restrisico na de maatregel.

## Schalen

| Score | Kans | Impact |
|---|---|---|
| 1 | Zeer onwaarschijnlijk (minder dan eens per 10 jaar) | Verwaarloosbaar |
| 2 | Onwaarschijnlijk (eens per 3 tot 10 jaar) | Klein, uren hinder voor enkele gebruikers |
| 3 | Mogelijk (eens per 1 tot 3 jaar) | Merkbaar, een afdeling een dag niet productief |
| 4 | Waarschijnlijk (eens per jaar) | Groot, bedrijfsproces valt dagen uit |
| 5 | Zeer waarschijnlijk (meerdere keren per jaar) | Ernstig, grote financiële schade of datalek |

De grenzen in de kolom Kans zijn voorbeelden; stel ze af op je organisatie.

## Beoordeling van de score

| Score kans × impact | Niveau | Reactie |
|---|---|---|
| 1 tot 4 | Laag | Accepteren en bewaken |
| 5 tot 9 | Gemiddeld | Maatregel plannen |
| 10 tot 16 | Hoog | Maatregel met prioriteit |
| 20 en 25 | Kritiek | Direct actie, eventueel op directieniveau |

## Uitgewerkt voorbeeld

| Risico | Kans | Impact | Score | Niveau | Maatregel | Restrisico |
|---|---|---|---|---|---|---|
| Ransomware versleutelt de fileserver | 3 | 5 | 15 | Hoog | Onveranderbare offsite back-up, MFA, patching, awareness | Kans 2 × impact 3 = 6, gemiddeld |
| Defecte schijf in de enige fileserver | 4 | 2 | 8 | Gemiddeld | RAID 6, bewaking, reserveschijf | Kans 2 × impact 1 = 2, laag |
| Uitval van de enige internetverbinding | 2 | 4 | 8 | Gemiddeld | Tweede verbinding via andere aanbieder | Kans 2 × impact 2 = 4, laag |
| Beheerder gebruikt een gedeeld admin-account | 5 | 3 | 15 | Hoog | Persoonlijke beheeraccounts, logging | Kans 2 × impact 2 = 4, laag |

Controle van een rekenregel: 3 × 5 = 15 valt in het bereik 10 tot 16 en is dus Hoog. 4 × 2 = 8 valt in 5 tot 9 en is Gemiddeld.

## Veelvoorkomende fouten

- Alleen aan kans denken en de impact niet beoordelen, of andersom.
- Scores gokken zonder ze te onderbouwen. Noteer waarom je een cijfer kiest, zodat een collega het kan beoordelen.
- De lijst maken maar niet bijwerken. Een risicoregister zonder eigenaar en deadline leidt tot niets.
- Restrisico niet laten accepteren door iemand met de bevoegdheid.

## Controle achteraf

- Heeft elk hoog of kritiek risico een eigenaar, maatregel en deadline?
- Is de matrix bijgewerkt na uitvoering van de maatregelen?

> [!INFO] De OWASP-methodiek gebruikt een eigen beoordeling van kans en impact en is gericht op applicatierisico's. De matrix hier is een eenvoudige generieke variant.

---
id: implementatie-testplan-sjabloon
title: Implementatie- en testplan, sjabloon
category: ontwerp
subcategory: Oplevering
description: Sjabloon voor een implementatieplan en testplan met testgevallen, acceptatiecriteria en voorbeeldcontroles voor netwerk, DNS en poorten.
kind: template
platform: Windows en Linux
version: Test-NetConnection en Resolve-DnsName vanaf Windows PowerShell 5.1; ping en dig/nslookup op Linux
difficulty: gemiddeld
tech: [PowerShell, Test-NetConnection, DNS]
tags: [implementatieplan, testplan, testgeval, acceptatie, oplevering, test-netconnection, resolve-dnsname, ping, uitrol, fallback, acceptatietest, go-live, sjabloon, template]
wp: [P2-K1-W1, B1-K2-W1, B1-K3-W1]
related: [wijzigingsbeheer-rfc-sjabloon, requirements-verzamelen, ip-adresplan-sjabloon, vlan-subnetplan-vlsm, beheerhandleiding-overdracht-checklist, test-netconnection]
rights: Geen verhoogde rechten nodig voor de testcommando's
status: practice
source: Test-NetConnection | https://learn.microsoft.com/en-us/powershell/module/nettcpip/test-netconnection | official | 2026-12
source: Resolve-DnsName | https://learn.microsoft.com/en-us/powershell/module/dnsclient/resolve-dnsname | official | 2026-12
---

## Doel

Vooraf vastleggen hoe een nieuwe of gewijzigde oplossing wordt ingevoerd en hoe vastgesteld wordt dat hij voldoet aan de eisen.

## Implementatieplan

| Onderdeel | Inhoud |
|---|---|
| Doel en scope | Wat wordt opgeleverd, wat valt erbuiten? |
| Voorwaarden | Hardware, licenties, toegang, goedkeuring, back-up gemaakt |
| Fasering | Pilot, deelgroep, volledige uitrol |
| Stappen | Genummerd, met verantwoordelijke en geplande tijd |
| Communicatie | Wie weet wanneer wat? |
| Risico's | Zie risicoanalyse |
| Terugvaloptie | Voorwaarden voor terugdraaien en de manier waarop |
| Oplevering | Wie accepteert, met welke criteria? |

## Testplan

| Nr | Testgeval | Uitvoering | Verwacht resultaat | Resultaat |
|---|---|---|---|---|
| T1 | Gateway bereikbaar vanuit VLAN 30 | Ping naar 10.10.30.1 | Antwoord ontvangen | Geslaagd / mislukt |
| T2 | Naamresolutie van de fileserver | Resolve-DnsName | Adres 10.10.20.15 | |
| T3 | Bestandsshare bereikbaar | Test-NetConnection poort 445 | TcpTestSucceeded: True | |
| T4 | Gastnetwerk bereikt interne servers niet | Test-NetConnection vanaf VLAN 40 | TcpTestSucceeded: False | |
| T5 | Herstel uit back-up | Restore van een testbestand | Bestand leesbaar | |

Een goed testplan bevat ook negatieve tests (wat mag niet kunnen?) en tests voor het terugdraaien.

## Commando's voor de tests

```powershell safe
Test-NetConnection -ComputerName srv-fs01 -Port 445
Resolve-DnsName srv-fs01.voorbeeld.local
```

```cmd safe
ping -n 4 10.10.30.1
nslookup srv-fs01.voorbeeld.local
```

Op Linux (ping beperkt tot 4 pogingen):

```bash safe
ping -c 4 10.10.30.1
```

## Verwachte uitvoer

```text output
ComputerName     : srv-fs01
RemotePort       : 445
TcpTestSucceeded : True
```

## Acceptatiecriteria

Spreek vooraf af wanneer de oplevering geslaagd is, bijvoorbeeld: alle Must-eisen getest en geslaagd, geen open storing met prioriteit hoog, beheerdocumentatie opgeleverd, back-up en monitoring actief.

## Veelvoorkomende fouten

- Alleen testen dat iets werkt en niet dat het niet kan wat niet mag.
- Testen met een beheerdersaccount; test met een gewone gebruiker, want rechten zijn vaak de oorzaak van problemen.
- Geen duidelijk eindcriterium, waardoor het project blijft doorlopen.
- `ping` mislukt terwijl de dienst werkt: ICMP kan geblokkeerd zijn. Test altijd de poort van de dienst zelf.

## Controle achteraf

- Zijn alle testresultaten vastgelegd met datum en uitvoerder?
- Is de oplevering getekend door de acceptant?
- Is de eerstvolgende evaluatie gepland?

---
id: beheerhandleiding-overdracht-checklist
title: Beheerhandleiding en overdracht, checklist
category: ontwerp
subcategory: Documentatie
description: Checklist voor een beheerhandleiding en de overdracht van een nieuwe oplossing aan het beheerteam, met inhoud, toegangsafspraken en aftekenpunten.
kind: template
platform: Platformonafhankelijk
version: Procesmatig; geen versieafhankelijkheid
difficulty: beginner
tech: [Documentatie]
tags: [beheerhandleiding, overdracht, oplevering, documentatie, handover, runbook, as-built, beheerdocument, checklist, acceptatie, contactlijst, sla, sjabloon, template]
wp: [P2-K1-W1, B1-K2-W2, B1-K3-W2]
related: [serverinventarisatie-sjabloon, backup-herstelprocedure, implementatie-testplan-sjabloon, wijzigingsbeheer-rfc-sjabloon, ip-adresplan-sjabloon]
rights: Geen verhoogde rechten nodig; wachtwoorden en sleutels staan in een kluis met eigen toegangsbeheer
status: unverified
---

## Doel

Zorgen dat het beheerteam een nieuwe omgeving zonder de bouwers kan beheren, herstellen en uitbreiden.

> [!VERIFIEER] Deze checklist is een praktische werkwijze zonder externe bron. Stem de inhoud af op de eisen van je organisatie of opdrachtgever.

## Inhoud van de beheerhandleiding

| Onderdeel | Wat staat erin? |
|---|---|
| Overzicht | Doel van de omgeving, architectuurschema, afhankelijkheden |
| As-built-gegevens | Werkelijk geïmplementeerde configuratie, IP-adressen, VLAN's, hostnamen |
| Inventaris | Servers, netwerkapparatuur, licenties, garantie |
| Toegang | Welke beheeraccounts en rollen bestaan; waar de wachtwoorden staan (nooit in het document zelf) |
| Dagelijks beheer | Controles, monitoring, logboeken, terugkerende taken |
| Back-up en herstel | Schema, bewaartermijn, herstelprocedure, laatste testdatum |
| Patchen en onderhoud | Onderhoudsvenster, procedure |
| Incidenten | Contactpersonen, escalatie, bekende storingen met oplossing |
| Wijzigingen | Hoe worden wijzigingen aangevraagd en goedgekeurd? |
| Leveranciers | Contactgegevens, contractnummers, supportvoorwaarden |

## Overdrachtschecklist

1. De beheerhandleiding is volledig en door een collega gelezen die niet bij de bouw betrokken was.
2. Alle beheeraccounts zijn aangemaakt, de tijdelijke bouwaccounts zijn verwijderd of uitgeschakeld.
3. Wachtwoorden en sleutels staan in de wachtwoordkluis; de bouwers hebben geen toegang meer.
4. Monitoring en meldingen zijn actief en komen bij het beheerteam aan.
5. Back-up is ingericht en een herstel is aantoonbaar getest.
6. Het beheerteam heeft het systeem onder begeleiding zelf bediend (praktijkoefening of walkthrough).
7. Openstaande punten staan op een lijst met eigenaar en deadline.
8. De inventaris en het adresplan kloppen met de werkelijkheid.
9. Beide partijen tekenen voor oplevering, met datum.

## Veelvoorkomende fouten

- Documentatie die beschrijft wat ontworpen was in plaats van wat is gebouwd.
- Wachtwoorden in het overdrachtsdocument, bijvoorbeeld in een bijlage per mail.
- Overdracht zonder praktijkoefening: de kennis blijft bij de bouwers.
- Geen afspraak over wie na de overdracht verantwoordelijk is voor garantiekwesties.

## Controle achteraf

- Kan een beheerder die het systeem niet kent, met alleen de handleiding een voorbeeldstoring oplossen en een herstel starten?
- Is na enkele weken nagevraagd welke informatie ontbrak, en is de handleiding aangevuld?

---
id: capaciteitsplanning
title: Capaciteitsplanning, RAID, bandbreedte en groei
category: ontwerp
subcategory: Capaciteit
description: Formules en rekenvoorbeelden voor bruikbare RAID-capaciteit, schijfgroei, geheugen, IOPS en bandbreedte, met commando's om huidig gebruik te meten.
kind: reference
platform: Platformonafhankelijk; meetcommando's voor Windows en Linux
version: Rekenregels; meetcommando's op Windows PowerShell 5.1 en gangbare Linux-distributies
difficulty: gemiddeld
tech: [RAID, PowerShell, Bash]
tags: [capaciteitsplanning, raid, raid1, raid5, raid6, raid10, bruikbare capaciteit, schijfruimte, groei, bandbreedte, mbit, mbyte, iops, write penalty, ram, sizing, tib, tb, formule]
wp: [P2-K1-W1, B1-K2-W2]
related: [backup-herstelprocedure, requirements-verzamelen, serverinventarisatie-sjabloon, vlan-subnetplan-vlsm, server-prestaties-get-counter-perfmon, linux-schijfbeheer-lsblk-df-du]
rights: Geen verhoogde rechten nodig voor de meetcommando's
status: general
source: Standard RAID levels | https://en.wikipedia.org/wiki/Standard_RAID_levels | general | 2026-12
source: Get-Counter | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-counter | official | 2026-12
---

## Doel

Vooraf berekenen hoeveel opslag, geheugen en bandbreedte nodig is, zodat een systeem de komende jaren voldoende ruimte heeft.

## RAID: bruikbare capaciteit

Met n schijven van gelijke grootte:

| RAID | Minimum aantal schijven | Bruikbare schijven | Voorbeeld | Tolerantie |
|---|---|---|---|---|
| RAID 1 (spiegel) | 2 | n / 2 | 2 × 4 TB: 4 TB | 1 schijf |
| RAID 5 | 3 | n − 1 | 8 × 4 TB: 28 TB | 1 schijf |
| RAID 6 | 4 | n − 2 | 8 × 4 TB: 24 TB | 2 schijven |
| RAID 10 (spiegels met striping) | 4, even aantal | n / 2 | 8 × 4 TB: 16 TB | 1 per spiegelpaar, minstens 1 |

Tolerantie is het aantal schijven dat mag uitvallen zonder dataverlies. Bij RAID 10 hangt het af van welke schijven uitvallen: valt een hele spiegel uit, dan is de data weg.

Fabrikanten rekenen in decimale terabytes (1 TB = 1.000.000.000.000 bytes), Windows toont binaire eenheden (TiB). Een schijf van 4 TB is ongeveer 3,64 TiB, dus 28 TB is ongeveer 25,5 TiB. Houd daar rekening mee bij het vergelijken van specificaties met wat Windows toont.

> [!WAARSCHUWING] RAID is geen back-up. Het beschermt tegen uitval van een schijf, niet tegen verwijderen, ransomware of brand. Een hot spare telt niet mee in de bruikbare capaciteit. Bij RAID 5 en grote schijven is de kans op een tweede fout tijdens de herbouw reëel; kies voor grote schijven bij voorkeur RAID 6 of 10.

## Groei van opslag

Formule bij een jaarlijkse groei g (bijvoorbeeld 20% = 0,20):

`Cn = C0 × (1 + g)^n`

Voorbeeld: 2 TB in gebruik, groei 20% per jaar, 3 jaar: 2 × 1,2 × 1,2 × 1,2 = 3,456 TB.

Als de volumes niet boven 70% gevuld mogen raken, is de benodigde bruikbare capaciteit 3,456 / 0,70 ≈ 4,94 TB. Een volume van 5 TB bruikbaar is dus net voldoende voor drie jaar.

Hoe lang duurt het voordat een volume vol raakt? Met een toegestane vulling van 3,5 TB (70% van 5 TB), 2 TB nu en 20% groei: n = ln(3,5 / 2) / ln(1,2) = 0,5596 / 0,1823 ≈ 3,07 jaar.

## Bandbreedte

- Omrekenen: 1 byte = 8 bits, dus Mbit/s ÷ 8 = MB/s.
- Tijd = hoeveelheid data ÷ doorvoersnelheid.

Voorbeeld lijn: 50 gebruikers gebruiken gemiddeld 2 Mbit/s tijdens gebruik, 60% is tegelijk actief, met 30% marge: 50 × 2 × 0,6 × 1,3 = 78 Mbit/s. Kies een lijn van minimaal 100 Mbit/s.

Voorbeeld overdracht: 500 GB over een Gigabit-verbinding met 80% effectief gebruik. 1000 Mbit/s × 0,8 = 800 Mbit/s = 100 MB/s. 500 GB = 500.000 MB, dus 500.000 / 100 = 5.000 seconden, ongeveer 83 minuten.

## Geheugen en IOPS

Geheugen voor virtualisatie: som van het toegewezen geheugen van de virtuele machines, plus geheugen voor het hostsysteem, plus marge. Voorbeeld: 6 VM's × 8 GB = 48 GB, plus 8 GB voor de host = 56 GB; met 20% marge 56 × 1,2 = 67,2 GB. Een configuratie van 64 GB is dus te krap.

IOPS-belasting op de schijven hangt af van het RAID-niveau door de schrijfstraf (write penalty): RAID 1 en 10 hebben 2, RAID 5 heeft 4, RAID 6 heeft 6.

Formule: IOPS op de schijven = leesopdrachten + schrijfopdrachten × schrijfstraf.

Voorbeeld: 1000 IOPS vanuit de applicatie, 70% lezen en 30% schrijven. Op RAID 5: 700 + 300 × 4 = 1900 IOPS. Op RAID 10: 700 + 300 × 2 = 1300 IOPS.

## Huidig gebruik meten

Windows, vrije ruimte op de schijven:

```powershell safe
Get-PSDrive -PSProvider FileSystem
Get-Counter '\LogicalDisk(_Total)\% Free Space'
```

Linux:

```bash safe
df -h
free -h
```

Meet over een langere periode (minstens een maand, inclusief pieken zoals maandafsluiting) en gebruik de piekwaarde, niet het gemiddelde, voor het ontwerp.

## Veelvoorkomende fouten

- Rekenen met ruwe schijfgrootte in plaats van bruikbare capaciteit.
- Geen groei meenemen, of één groeipercentage aannemen zonder het te meten.
- Vergeten dat back-ups, snapshots en logbestanden ook ruimte kosten.
- Mbit/s en MB/s verwarren, waardoor een berekening een factor 8 afwijkt.

## Controle achteraf

- Is de berekening bewaard met aannames (groei, marge, RAID-niveau) en de datum?
- Is een herbeoordeling gepland, bijvoorbeeld elk half jaar of bij een grote wijziging in gebruik?
