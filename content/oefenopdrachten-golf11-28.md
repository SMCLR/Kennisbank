---
id: oefen-cisco-span-poortspiegeling-wireshark
title: Oefenopdracht: Verkeer van een switchpoort spiegelen met SPAN en vastleggen in Wireshark
category: oefenopdrachten
subcategory: cisco
description: De student richt een lokale SPAN-sessie in op een Cisco-switch en legt het gespiegelde verkeer van een clientpoort vast op een laptop met Wireshark.
kind: template
platform: Cisco IOS-switch
difficulty: gemiddeld
tech: [Cisco IOS, SPAN, Wireshark]
tags: [oefenopdracht, span, poortspiegeling, wireshark, monitor-session, packet-capture]
wp: [B1-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert verkeer van één switchpoort te laten kopiëren naar een andere poort, zodat je met Wireshark kunt meekijken zonder de client te storen. Je legt vast welke poort bron is, welke poort bestemming is en wat je in de capture ziet.

## Voorbereiding

- Een Cisco-switch in een testopstelling, met een client (pc) op een poort, bijvoorbeeld GigabitEthernet0/5.
- Een laptop met Wireshark, aangesloten op een vrije poort, bijvoorbeeld GigabitEthernet0/24.
- Console- of SSH-toegang in de bevoegde modus.

## Opdracht

1. Controleer eerst of de bestemmingspoort leeg is en niet in gebruik is voor iets anders.
2. Maak de sessie aan:

```text
configure terminal
monitor session 1 source interface GigabitEthernet0/5 both
monitor session 1 destination interface GigabitEthernet0/24
end
```

3. Toon de sessie met `show monitor session 1` en controleer de bron, de richting en de bestemming.
4. Start Wireshark op de laptop, kies de netwerkkaart en begin de capture.
5. Laat de client een website openen en een ping uitvoeren. Zoek in Wireshark met het weergavefilter `icmp` en `dns` naar dit verkeer.
6. Wijzig de richting naar alleen ontvangen verkeer (`rx`) en kijk wat er in de capture verandert.

## Wat je vastlegt

| Onderdeel | Waarde |
|---|---|
| Bronpoort en richting | |
| Bestemmingspoort | |
| Aantal pakketten na 1 minuut | |
| Verschil tussen `rx`, `tx` en `both` | |

## Opruimen

De bestemmingspoort werkt tijdens de sessie niet als gewone poort. Verwijder de sessie als je klaar bent.

```text danger
configure terminal
no monitor session 1
end
```

## Controle achteraf

- `show monitor session 1` toont de juiste bron en bestemming tijdens de opdracht.
- Je zag het verkeer van de client in Wireshark, ook het verkeer dat niet voor de laptop bedoeld was.
- Na het opruimen geeft `show monitor` geen sessie meer weer.
- Je kunt uitleggen waarom een gespiegelde poort geen normale netwerkverbinding voor de laptop is.

---
id: oefen-cisco-switch-fabrieksinstellingen-vlan-dat
title: Oefenopdracht: Een gebruikte switch volledig terugzetten naar fabrieksinstellingen inclusief vlan.dat
category: oefenopdrachten
subcategory: cisco
description: De student wist de startup-config en vlan.dat van een tweedehands switch, herstart hem en toont aan dat er geen oude configuratie of VLAN's meer over zijn.
kind: template
platform: Cisco IOS-switch
difficulty: beginner
tech: [Cisco IOS, vlan.dat, startup-config]
tags: [oefenopdracht, factory-reset, vlan-dat, startup-config, switch, reload]
wp: [B1-K1-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je zet een gebruikte switch terug naar een schone staat, zodat er geen oude wachtwoorden, VLAN's of poortinstellingen overblijven. Het belangrijkste leerpunt is dat `write erase` alleen de startup-config wist, terwijl de VLAN-database apart in `vlan.dat` staat.

## Voorbereiding

- Een tweedehands of testswitch waarop je alle gegevens mag verliezen.
- Consoletoegang in de bevoegde modus.
- Voordat je wist: noteer met `show vlan brief` welke VLAN's er nu zijn.

## Opdracht

1. Toon de huidige situatie met `show startup-config` en `dir flash:`. Controleer of `vlan.dat` in de lijst staat.
2. Wis de configuratie en de VLAN-database. Deze commando's kunnen niet ongedaan worden gemaakt.

```text danger
write erase
delete flash:vlan.dat
```

3. Bevestig de vragen met Enter. Bij `delete` vraagt de switch om de bestandsnaam en een bevestiging.
4. Start de switch opnieuw op met `reload`. Als de switch vraagt of je de gewijzigde configuratie wilt opslaan, antwoord je `no`.
5. Doorloop na het opstarten de eerste-instellingenvraag (of antwoord `no` en ga naar de prompt).
6. Controleer de lege toestand met de commando's uit de tabel hieronder.

## Wat je vastlegt

| Controle | Verwacht resultaat |
|---|---|
| `show running-config` | Alleen standaardinstellingen, geen eigen hostnaam of wachtwoorden |
| `show vlan brief` | Alleen VLAN 1 en de standaard-VLAN's 1002 tot en met 1005 |
| `dir flash:` | Geen `vlan.dat` en geen oud configuratiebestand |
| `show interfaces status` | Alle poorten in VLAN 1 |

## Controle achteraf

- Na de herstart staat er geen oude hostnaam, gebruiker of enable-wachtwoord meer op de switch.
- `show vlan brief` toont geen eigen VLAN's.
- Je kunt uitleggen waarom alleen `write erase` niet genoeg is om VLAN's te verwijderen.
- Je hebt de uitkomst van de vier controles in de tabel genoteerd.

---
id: oefen-linux-umask-standaardrechten
title: Oefenopdracht: Standaardrechten van nieuwe bestanden en mappen bepalen met umask
category: oefenopdrachten
subcategory: linux
description: De student voorspelt met verschillende umask-waarden de rechten van nieuwe bestanden en mappen, controleert dat met ls -l en maakt een gekozen umask blijvend.
kind: template
platform: Linux (Debian, Ubuntu of RHEL-familie)
difficulty: beginner
tech: [Bash, umask, chmod]
tags: [oefenopdracht, umask, bestandsrechten, ls, chmod, permissies]
wp: [B1-K1-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert hoe de umask bepaalt welke rechten een nieuw bestand of nieuwe map krijgt. Je rekent het eerst uit en controleert het daarna op het systeem.

## Voorbereiding

- Een gewone gebruiker op een Linux-systeem met een Bash-shell.
- Een lege testmap, bijvoorbeeld `mkdir ~/umasktest && cd ~/umasktest`.

## Opdracht

1. Lees je huidige umask met `umask`. Vaak is dat `0022`.
2. Reken uit: een nieuw bestand begint met 666, een nieuwe map met 777. De umask haalt rechten daarvan af.
3. Vul de voorspelling in de tabel in en test daarna elke waarde:

```bash
umask 022
touch bestand022; mkdir map022
umask 027
touch bestand027; mkdir map027
umask 077
touch bestand077; mkdir map077
ls -ld bestand* map*
stat -c '%a %n' bestand* map*
```

4. Vergelijk je voorspelling met de uitvoer.
5. Kies de umask die past bij een gedeelde projectmap waar de groep mag lezen maar niet schrijven, en maak die blijvend in `~/.bashrc`:

```bash
echo 'umask 027' >> ~/.bashrc
```

6. Open een nieuwe terminal en controleer met `umask` dat de waarde is overgenomen.

## Wat je vastlegt

| Umask | Bestand (verwacht) | Map (verwacht) |
|---|---|---|
| 022 | 644 | 755 |
| 027 | 640 | 750 |
| 077 | 600 | 700 |

## Controle achteraf

- Je voorspellingen kwamen overeen met de uitvoer van `stat`.
- Je kunt uitleggen waarom een nieuw bestand nooit uitvoerrechten krijgt, ook niet met umask 000.
- Een nieuwe terminal toont de umask die je in `~/.bashrc` hebt gezet.
- Je hebt de testmap opgeruimd met `rm -r ~/umasktest`.

---
id: oefen-linux-sftp-only-gebruiker-chroot
title: Oefenopdracht: Een SFTP-gebruiker zonder shell opsluiten in een eigen map met ChrootDirectory
category: oefenopdrachten
subcategory: linux
description: De student richt via een Match-blok in sshd_config een gebruiker in die alleen via SFTP in een eigen chroot-map kan werken en test dat SSH-shelltoegang wordt geweigerd.
kind: template
platform: Linux met OpenSSH-server
difficulty: gevorderd
tech: [OpenSSH, sshd_config, SFTP]
tags: [oefenopdracht, sftp, chroot, chrootdirectory, sshd, match]
wp: [B1-K1-W3]
status: general
source: OpenSSH | https://www.openssh.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je richt een gebruiker in die bestanden mag uploaden via SFTP, maar geen shell krijgt en niets buiten de eigen map kan zien.

## Voorbereiding

- Een testserver met OpenSSH-server en sudo-rechten.
- Een tweede open SSH-sessie, zodat je jezelf niet buitensluit bij een fout in de configuratie.
- Maak een kopie van de configuratie: `sudo cp /etc/ssh/sshd_config /etc/ssh/sshd_config.bak`.

## Opdracht

1. Maak de gebruiker en de mappen. De chroot-map moet van root zijn en mag niet schrijfbaar zijn voor anderen. Dat is een eis van sshd.

```bash
sudo useradd -M -s /usr/sbin/nologin sftpgebruiker
sudo passwd sftpgebruiker
sudo mkdir -p /srv/sftp/sftpgebruiker/upload
sudo chown root:root /srv/sftp/sftpgebruiker
sudo chmod 755 /srv/sftp/sftpgebruiker
sudo chown sftpgebruiker: /srv/sftp/sftpgebruiker/upload
```

2. Voeg onderaan `/etc/ssh/sshd_config` dit blok toe:

```text
Match User sftpgebruiker
    ChrootDirectory /srv/sftp/sftpgebruiker
    ForceCommand internal-sftp
    AllowTcpForwarding no
    X11Forwarding no
```

3. Controleer de syntaxis met `sudo sshd -t` en herlaad daarna de dienst met `sudo systemctl reload ssh` (op de RHEL-familie heet de dienst `sshd`).
4. Test met `sftp sftpgebruiker@localhost`. Voer `pwd` en `ls` uit en upload een bestand naar `upload`.
5. Probeer `ssh sftpgebruiker@localhost` en noteer wat er gebeurt.

## Wat je vastlegt

| Test | Resultaat |
|---|---|
| `pwd` in sftp | Wordt `/` weergegeven |
| Uploaden naar `/upload` | Gelukt |
| Uploaden naar `/` | Geweigerd |
| SSH met shell | Geen shell |

## Controle achteraf

- `sshd -t` meldt geen fouten en de dienst draait.
- De gebruiker ziet alleen de eigen map en kan alleen in `upload` schrijven.
- Een SSH-poging levert geen shell op.
- Je kunt uitleggen waarom de chroot-map niet van de gebruiker zelf mag zijn.

---
id: oefen-virtualisatie-p2v-disk2vhd-hyperv
title: Oefenopdracht: Een fysieke Windows-pc virtualiseren met Disk2vhd en opstarten in Hyper-V
category: oefenopdrachten
subcategory: virtualisatie
description: De student maakt met Disk2vhd een VHDX van een fysieke testcomputer, koppelt die aan een nieuwe Hyper-V-VM en lost eventuele opstart- en netwerkproblemen op.
kind: template
platform: Windows 10 of 11 met Hyper-V
difficulty: gemiddeld
tech: [Disk2vhd, Hyper-V, PowerShell]
tags: [oefenopdracht, p2v, disk2vhd, hyper-v, vhdx, virtualisatie]
wp: [B1-K1-W2]
status: general
source: Microsoft Sysinternals | https://learn.microsoft.com/sysinternals/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je zet een fysieke Windows-computer om naar een virtuele machine (P2V) en legt vast welke aanpassingen nodig waren om de VM te laten werken.

## Voorbereiding

- Een fysieke testcomputer met Windows, waarvan je een kopie mag maken.
- Een Hyper-V-host en een externe schijf of netwerkshare met genoeg ruimte.
- Disk2vhd van Sysinternals op de testcomputer.
- Bepaal het opstarttype: `Get-Disk | Select Number, PartitionStyle`. MBR betekent een Generation 1-VM, GPT een Generation 2-VM.

## Opdracht

1. Start Disk2vhd op de testcomputer, vink de volumes aan die nodig zijn om te starten (systeemvolume en eventuele opstartpartitie) en kies het uitvoerbestand op een schijf die niet wordt vastgelegd.
2. Laat de optie voor VHDX aan staan en maak de kopie. Dit kan lang duren.
3. Kopieer het bestand naar de Hyper-V-host en maak een VM. Schakel eerst een privé-switch in, zodat de kopie niet met dezelfde naam en hetzelfde IP-adres op het echte netwerk verschijnt:

```powershell
New-VMSwitch -Name P2V-Prive -SwitchType Private
New-VM -Name P2V-Test -Generation 1 -MemoryStartupBytes 4GB -VHDPath D:\VM\testpc.vhdx -SwitchName P2V-Prive
Start-VM -Name P2V-Test
```

4. Los problemen op. Een blauw scherm bij opstarten wijst vaak op een verkeerde generatie of een ontbrekende opstartpartitie.
5. Controleer in de VM de schermresolutie, het netwerk en eventuele oude stuurprogramma's in Apparaatbeheer.

## Wat je vastlegt

| Onderdeel | Waarde |
|---|---|
| Partitiestijl en gekozen generatie | |
| Grootte van het VHDX-bestand | |
| Fout bij eerste start en oplossing | |
| Netwerkstatus in de VM | |

## Controle achteraf

- De VM start en toont het Windows-bureaublad.
- De VM staat op een geïsoleerde switch, niet naast de fysieke computer op het productienetwerk.
- Je kunt uitleggen waarom de generatie van de VM bij het opstarttype moet passen.
- Je hebt vastgelegd of Windows opnieuw geactiveerd moest worden.

---
id: oefen-windows-server-dns-secundaire-zone-zoneoverdracht
title: Oefenopdracht: Een secundaire DNS-zone op een tweede server inrichten en de zoneoverdracht testen
category: oefenopdrachten
subcategory: windows-server
description: De student staat op de primaire DNS-server zoneoverdracht toe aan één server, maakt daar een secundaire zone aan en controleert na een recordwijziging dat de overdracht werkt.
kind: template
platform: Windows Server 2019 of 2022
difficulty: gemiddeld
tech: [DNS, PowerShell, Zoneoverdracht]
tags: [oefenopdracht, dns, secundaire-zone, zoneoverdracht, soa, windows-server]
wp: [B1-K2-W2]
status: general
source: Microsoft | https://learn.microsoft.com/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je zorgt dat een tweede DNS-server een kopie van een zone bijhoudt, zodat namen blijven werken als de primaire server uitvalt. Je beperkt de overdracht tot één bekende server.

## Voorbereiding

- Twee Windows-servers met de DNS-rol: DNS1 (192.168.10.11, primair) en DNS2 (192.168.10.12, secundair).
- Op DNS1 bestaat de zone `lab.local`.
- TCP-poort 53 is open tussen beide servers; zoneoverdracht gebruikt TCP.

## Opdracht

1. Sta op DNS1 de overdracht alleen toe aan DNS2:

```powershell
Set-DnsServerPrimaryZone -Name lab.local -SecureSecondaries TransferToSecureServers -SecondaryServers 192.168.10.12
```

2. Maak op DNS2 de secundaire zone:

```powershell
Add-DnsServerSecondaryZone -Name lab.local -ZoneFile lab.local.dns -MasterServers 192.168.10.11
```

3. Controleer op DNS2 met `Get-DnsServerZone -Name lab.local` dat de zone bestaat en records bevat.
4. Voeg op DNS1 een nieuw record toe:

```powershell
Add-DnsServerResourceRecordA -Name test01 -ZoneName lab.local -IPv4Address 192.168.10.50
```

5. Vraag DNS2 een overdracht te starten en zoek het record op:

```powershell
Start-DnsServerZoneTransfer -Name lab.local
Resolve-DnsName test01.lab.local -Server 192.168.10.12
```

6. Vergelijk het serienummer van het SOA-record op beide servers met `Get-DnsServerResourceRecord -ZoneName lab.local -RRType SOA`.

## Wat je vastlegt

| Onderdeel | Waarde |
|---|---|
| SOA-serienummer voor de wijziging | |
| SOA-serienummer na de wijziging op DNS1 | |
| SOA-serienummer op DNS2 na overdracht | |
| Resultaat van `Resolve-DnsName` | |

## Controle achteraf

- DNS2 geeft het nieuwe record terug zonder dat je het zelf hebt aangemaakt.
- Het SOA-serienummer is op beide servers gelijk.
- Een overdrachtsverzoek vanaf een andere server wordt geweigerd.
- Je kunt uitleggen waarom zoneoverdracht naar elke server onveilig is.

---
id: oefen-security-webserverlog-aanvalspogingen
title: Oefenopdracht: Aanvalspogingen herkennen in een webserverlog aan de hand van verdachte verzoekpatronen
category: oefenopdrachten
subcategory: security
description: De student doorzoekt een aangeleverd Apache- of Nginx-accesslog op signalen zoals directory traversal, SQL-injectiepogingen en scannerverkeer en rapporteert welke IP-adressen opvallen.
kind: template
platform: Linux of WSL met Apache- of Nginx-accesslog
difficulty: gemiddeld
tech: [grep, awk, Apache, Nginx]
tags: [oefenopdracht, logboek, accesslog, sql-injectie, directory-traversal, scanner]
wp: [B1-K3-W1]
status: general
source: OWASP | https://owasp.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert in een groot accesslog de verzoeken te vinden die op een aanval lijken en te beoordelen of die aanval gelukt is. Je rapporteert de opvallende IP-adressen.

## Voorbereiding

- Een accesslog in het gebruikelijke gecombineerde formaat (bij Apache vaak `/var/log/apache2/access.log`, bij Nginx `/var/log/nginx/access.log`), of een door de docent aangeleverd bestand `access.log`.
- Een Linux-shell of WSL. Werk alleen op een kopie van het log.

## Opdracht

1. Bekijk de topvijftien IP-adressen op aantal verzoeken:

```bash
awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -15
```

2. Zoek naar directory traversal:

```bash
grep -E '\.\./|%2e%2e' access.log
```

3. Zoek naar SQL-injectiepogingen:

```bash
grep -Ei "union(%20| |\+)+select|or(%20| |\+)+1=1|sleep\(" access.log
```

4. Zoek naar bekende scannertools en gevoelige bestanden:

```bash
grep -Ei 'sqlmap|nikto|nmap' access.log
grep -E '/\.env|/\.git|wp-login\.php|phpmyadmin' access.log
```

5. Tel per IP-adres de verzoeken met statuscode 404, een teken van scannen:

```bash
awk '$9==404 {print $1}' access.log | sort | uniq -c | sort -rn | head
```

6. Controleer van elk verdacht verzoek de statuscode. Een 200 betekent dat de server antwoordde, een 403 of 404 dat de poging afgevangen of niet gevonden is.

## Wat je vastlegt

| IP-adres | Soort poging | Voorbeeldverzoek | Statuscode | Gelukt? |
|---|---|---|---|---|
| | | | | |

## Controle achteraf

- Je rapport noemt minstens drie verschillende soorten patronen met een voorbeeldregel.
- Bij elk IP-adres staat of de poging een 200 of een foutcode kreeg.
- Je hebt benoemd dat een logregel geen bewijs is dat een aanval gelukt is.
- Je geeft een aanbeveling, bijvoorbeeld blokkeren, een webapplicatiefirewall of de gevoelige bestanden afschermen.

---
id: oefen-ontwerp-stakeholderanalyse-macht-belang
title: Oefenopdracht: Stakeholders van een netwerkvervanging indelen in een macht-belangmatrix
category: oefenopdrachten
subcategory: ontwerp
description: De student brengt voor een casus over het vervangen van het schoolnetwerk alle belanghebbenden in kaart, plaatst ze in een macht-belangmatrix en kiest per kwadrant een communicatieaanpak.
kind: template
platform: Documentatie en projectaanpak
difficulty: beginner
tech: [Stakeholderanalyse, Macht-belangmatrix]
tags: [oefenopdracht, stakeholders, macht-belangmatrix, communicatie, project, casus]
wp: [P2-K1-W1]
status: general
source: Eigen opdracht | https://www.rijksoverheid.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert dat een technisch project pas slaagt als je weet wie er iets van vindt, wie erover beslist en wie er last van heeft. Je maakt een stakeholderanalyse voor een netwerkvervanging.

## Casus

Een school met 800 leerlingen vervangt in de zomervakantie alle switches en de wifi. In die periode is het netwerk een paar dagen onderbroken. Er is een beperkt budget en een vaste opleverdatum voor de start van het schooljaar.

## Opdracht

1. Noem minstens acht belanghebbenden, bijvoorbeeld de directie, het schoolbestuur, de ICT-beheerders, docenten, leerlingen, ouders, de conciërge, de leverancier en de medezeggenschapsraad.
2. Geef elke stakeholder een score van 1 tot 5 voor macht (kan het project stoppen of bijsturen) en voor belang (heeft er last of baat van).
3. Plaats iedereen in de matrix op basis van de scores. Gebruik 3 als grens tussen laag en hoog.
4. Kies per kwadrant een aanpak en een communicatiemiddel.

## Indeling per kwadrant

| Kwadrant | Aanpak | Voorbeeld van communicatie |
|---|---|---|
| Hoge macht, hoog belang | Nauw betrekken | Overleg voor elke belangrijke keuze |
| Hoge macht, laag belang | Tevreden houden | Korte voortgangsrapportage |
| Lage macht, hoog belang | Goed informeren | Nieuwsbrief en uitleg over de storingsdagen |
| Lage macht, laag belang | Volgen | Bericht op het intranet |

## Wat je vastlegt

| Stakeholder | Macht (1-5) | Belang (1-5) | Kwadrant | Aanpak |
|---|---|---|---|---|
| | | | | |

## Controle achteraf

- Elke stakeholder staat in precies één kwadrant, met een score die je kunt onderbouwen.
- Per kwadrant staat een concrete communicatieaanpak, geen algemene tekst.
- Je hebt benoemd welke stakeholder jij het grootste risico voor het project vindt en waarom.
- Je kunt uitleggen waarom de indeling kan veranderen tijdens het project.

---
id: oefen-powershell-secretmanagement-kluis
title: Oefenopdracht: Een wachtwoord uit een script halen en opslaan in een SecretManagement-kluis
category: oefenopdrachten
subcategory: automatisering
description: De student installeert SecretManagement met SecretStore, slaat een servicewachtwoord op in de kluis en past een bestaand script aan zodat het het geheim daar ophaalt in plaats van uit platte tekst.
kind: template
platform: PowerShell 7 of Windows PowerShell 5.1
difficulty: gemiddeld
tech: [PowerShell, SecretManagement, SecretStore]
tags: [oefenopdracht, secretmanagement, secretstore, wachtwoord, script, geheimen]
wp: [B1-K3-W2]
status: general
source: Microsoft | https://learn.microsoft.com/powershell/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je haalt een wachtwoord uit de platte tekst van een script en bewaart het versleuteld in een kluis. Het script vraagt het geheim op als het draait.

## Voorbereiding

- Een testscript met een wachtwoord in platte tekst, bijvoorbeeld:

```powershell
$gebruiker = 'svc-backup'
$wachtwoord = '<wachtwoord>'
$cred = New-Object System.Management.Automation.PSCredential($gebruiker, (ConvertTo-SecureString $wachtwoord -AsPlainText -Force))
```

- Toegang tot internet om modules uit de PowerShell Gallery te installeren.

## Opdracht

1. Installeer de modules en registreer de kluis:

```powershell
Install-Module Microsoft.PowerShell.SecretManagement, Microsoft.PowerShell.SecretStore -Scope CurrentUser
Register-SecretVault -Name LabKluis -ModuleName Microsoft.PowerShell.SecretStore -DefaultVault
```

2. Bij het eerste gebruik vraagt SecretStore om een kluiswachtwoord. Kies er een en onthoud het.
3. Sla het geheim op zonder het in de commandogeschiedenis te zetten:

```powershell
Set-Secret -Name SvcBackup -Secret (Read-Host -AsSecureString 'Wachtwoord voor svc-backup')
Get-SecretInfo
```

4. Pas het script aan zodat het geen wachtwoord meer bevat:

```powershell
$gebruiker = 'svc-backup'
$cred = New-Object System.Management.Automation.PSCredential($gebruiker, (Get-Secret -Name SvcBackup))
```

5. Voer het script uit en controleer dat de inloggegevens werken.
6. Verwijder de oude regel met het wachtwoord uit elke kopie en uit de versiegeschiedenis. Verander het wachtwoord, want het stond eerder leesbaar in het script.

## Wat je vastlegt

| Onderdeel | Waarde |
|---|---|
| Naam van de kluis | |
| Naam van het geheim | |
| Resultaat van `Get-SecretInfo` | |
| Waar het oude wachtwoord nog stond | |

## Controle achteraf

- Het script bevat nergens meer een wachtwoord in platte tekst.
- `Get-SecretInfo` toont het geheim, zonder de waarde.
- Het script draait en vraagt het geheim uit de kluis op.
- Je kunt uitleggen waarom een geautomatiseerde taak zonder gebruiker een andere kluisinstelling nodig heeft dan een interactieve sessie.
