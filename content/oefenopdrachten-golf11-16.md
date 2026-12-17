---
id: oefen-wsrv-fsrm-screening
title: Oefenopdracht: Bepaalde bestandstypen blokkeren met FSRM-bestandsscreening
category: oefenopdrachten
subcategory: bestandsserver
description: Een screen weigert ongewenste bestandstypen op een share en meldt pogingen.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, FSRM, PowerShell]
tags: [oefenopdracht, fsrm, bestandsscreening, bestandsserver, share, powershell]
wp: [B1-K1-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een map op een bestandsserver beschermen tegen bestanden die er niet thuishoren, zoals muziek of video. Je bewijst dat het screen echt blokkeert.

## Voorbereiding

Je hebt een Windows Server-VM met een gedeelde map `D:\Shares\Afdeling` en een testgebruiker die erin mag schrijven. Je werkt als beheerder.

## Opdracht

1. Installeer de rol File Server Resource Manager (FSRM).
2. Maak een bestandsgroep met de patronen `*.mp3` en `*.mp4`.
3. Maak een actieve sjabloon die deze groep blokkeert en een gebeurtenis in het logboek schrijft.
4. Pas het sjabloon toe op de map.
5. Probeer als testgebruiker via de share een bestand `test.mp3` op te slaan.
6. Zoek de melding in het logboek Toepassing.

## Voorbeeldcommando's

```powershell change
Install-WindowsFeature FS-Resource-Manager -IncludeManagementTools
New-FsrmFileGroup -Name "Testmedia" -IncludePattern @("*.mp3","*.mp4")
$actie = New-FsrmAction -Type Event -EventType Warning -Body "Geblokkeerd bestand: [Source File Path]"
New-FsrmFileScreenTemplate -Name "Geen media" -Active -IncludeGroup "Testmedia" -Notification $actie
New-FsrmFileScreen -Path "D:\Shares\Afdeling" -Template "Geen media"
```

```powershell safe
Get-FsrmFileScreen -Path "D:\Shares\Afdeling"
Get-FsrmFileGroup -Name "Testmedia"
```

Een actief screen (`-Active`) blokkeert echt. Zonder die schakelaar is het een passief screen en wordt alleen gemeld.

## Opruimen

Verwijder het screen als de oefening klaar is.

```powershell danger
Remove-FsrmFileScreen -Path "D:\Shares\Afdeling" -Confirm:$false
```

## Controle achteraf

- Het opslaan van `test.mp3` mislukt met een melding dat toegang is geweigerd.
- Een gewoon `.docx`-bestand kun je nog wel opslaan.
- In het logboek Toepassing staat een waarschuwing met het pad van het geblokkeerde bestand.
- Je kunt uitleggen wat het verschil is tussen een actief en een passief screen.

---
id: oefen-wsrv-accountvergrendeling
title: Oefenopdracht: Accountvergrendelingsbeleid testen en een vergrendeld account ontgrendelen
category: oefenopdrachten
subcategory: active directory
description: Een lockout wordt veroorzaakt, de bron opgespoord en het account ontgrendeld.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Active Directory, PowerShell, Groepsbeleid]
tags: [oefenopdracht, lockout, accountvergrendeling, active-directory, eventlog, ontgrendelen]
wp: [B1-K1-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert hoe een accountvergrendeling ontstaat, hoe je de veroorzaker vindt en hoe je het account veilig ontgrendelt.

## Voorbereiding

Je hebt een domein met een domeincontroller, een Windows-client en een testgebruiker `lockout.test`. Het domeinbeleid voor accountvergrendeling staat op een drempel van 3 mislukte pogingen (Account Lockout Threshold). Gebruik nooit een echt account.

## Opdracht

1. Controleer de huidige instellingen van het wachtwoordbeleid.
2. Meld je op de client drie keer aan met een fout wachtwoord als `lockout.test`.
3. Controleer in Active Directory of het account vergrendeld is.
4. Zoek op de PDC-emulator de gebeurtenis die de vergrendeling vastlegt en lees uit welke computer de pogingen kwamen.
5. Ontgrendel het account.

## Voorbeeldcommando's

```powershell safe
Get-ADDefaultDomainPasswordPolicy | Select LockoutThreshold, LockoutDuration, LockoutObservationWindow
Get-ADUser lockout.test -Properties LockedOut, BadLogonCount, LockoutTime
Search-ADAccount -LockedOut
$pdc = (Get-ADDomain).PDCEmulator
Get-WinEvent -ComputerName $pdc -FilterHashtable @{LogName='Security'; Id=4740} -MaxEvents 5
```

Gebeurtenis 4740 betekent dat een account is vergrendeld. In de tekst staat de naam van de computer waar de pogingen vandaan kwamen.

```powershell change
Unlock-ADAccount -Identity lockout.test
```

## Controle achteraf

- `Get-ADUser` toont `LockedOut : True` na de pogingen en `False` na het ontgrendelen.
- Je hebt de naam van de bronclient uit gebeurtenis 4740 gehaald.
- Je kunt uitleggen waarom een vergrendeling vaak komt door een oud wachtwoord op een telefoon, geplande taak of gekoppelde schijf.
- Aanmelden met het juiste wachtwoord lukt weer.

---
id: oefen-wsrv-wmi-filter
title: Oefenopdracht: Een GPO alleen op laptops toepassen met een WMI-filter
category: oefenopdrachten
subcategory: groepsbeleid
description: Een WMI-query beperkt de werking van een GPO tot draagbare apparaten.
kind: template
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Groepsbeleid, WMI, PowerShell]
tags: [oefenopdracht, gpo, wmi-filter, laptop, groepsbeleid, gpresult]
wp: [B1-K1-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een groepsbeleid alleen laten werken op bepaalde computers, zonder aparte OU's te maken. Hier zijn dat laptops.

## Voorbereiding

Je hebt een domeincontroller met Groepsbeleidsbeheer (GPMC), een OU met testcomputers en een bestaande testGPO die al aan die OU is gekoppeld. Een virtuele machine meldt zich meestal niet als laptop, dus je ziet waarschijnlijk dat het filter de GPO weigert.

## Opdracht

1. Vraag op een client het chassistype op.
2. Maak in GPMC onder WMI Filters een nieuw filter met de naam `Alleen laptops`.
3. Gebruik de naamruimte `root\CIMv2` en de query hieronder.
4. Koppel het filter op het tabblad Scope van de testGPO.
5. Werk het beleid bij op de client en bekijk het resultaat.

## Voorbeeldcommando's

```powershell safe
Get-CimInstance Win32_SystemEnclosure | Select-Object ChassisTypes
```

```text
SELECT * FROM Win32_SystemEnclosure WHERE ChassisTypes = 8 OR ChassisTypes = 9 OR ChassisTypes = 10 OR ChassisTypes = 14
```

```powershell change
gpupdate /force
gpresult /r /scope computer
```

In de uitvoer van `gpresult` staat de GPO onder Applied Group Policy Objects als het filter klopt, en onder Denied GPOs met als reden het WMI-filter als de query niet past.

## Controle achteraf

- De VM zonder laptopchassistype toont de GPO als geweigerd door het WMI-filter.
- Na het aanpassen van de query zodat jouw chassistype erbij hoort, wordt de GPO wel toegepast.
- Je kunt uitleggen waarom een WMI-filter elke keer extra verwerkingstijd kost bij het opstarten.
- Je hebt het filter weer verwijderd van de testGPO als je klaar bent.

---
id: oefen-wsrv-nic-teaming
title: Oefenopdracht: Twee netwerkkaarten bundelen met NIC Teaming en failover testen
category: oefenopdrachten
subcategory: netwerk
description: Twee adapters vormen een team en het uitvallen van één link wordt gesimuleerd.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows Server, NIC Teaming, PowerShell]
tags: [oefenopdracht, nic-teaming, lbfo, failover, netwerk, powershell]
wp: [B1-K1-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert twee netwerkkaarten samenvoegen tot één logische verbinding en je bewijst dat het verkeer doorloopt als één kaart uitvalt.

## Voorbereiding

Je hebt een Windows Server-VM met twee netwerkadapters in hetzelfde netwerk, hier `Ethernet` en `Ethernet 2`. Werk via de VM-console, niet via een RDP-sessie die over een van de adapters loopt. Tijdens het maken van het team valt de verbinding kort weg.

## Opdracht

1. Noteer de huidige IP-instellingen en adapternamen.
2. Maak een team met beide adapters in de modus Switch Independent.
3. Controleer de status van het team en de leden.
4. Geef het teamadapter een IP-adres, of laat het via DHCP lopen.
5. Start vanaf een andere machine een doorlopende ping naar de server.
6. Schakel een lid uit en kijk of de ping doorloopt.
7. Schakel het lid weer in.

## Voorbeeldcommando's

```powershell change
New-NetLbfoTeam -Name "Team1" -TeamMembers "Ethernet","Ethernet 2" -TeamingMode SwitchIndependent -LoadBalancingAlgorithm Dynamic
Disable-NetAdapter -Name "Ethernet 2" -Confirm:$false
Enable-NetAdapter -Name "Ethernet 2"
```

```powershell safe
Get-NetLbfoTeam
Get-NetLbfoTeamMember
Get-NetAdapter
```

## Opruimen

Het verwijderen van het team verbreekt de bundel en het teamadapter verdwijnt.

```powershell danger
Remove-NetLbfoTeam -Name "Team1" -Confirm:$false
```

## Controle achteraf

- `Get-NetLbfoTeam` toont de status `Up` en beide leden.
- Bij het uitschakelen van een lid verliest de ping hooguit enkele pakketten.
- Na het inschakelen staat het lid weer als actief in `Get-NetLbfoTeamMember`.
- Je kunt uitleggen dat Hyper-V-hosts vaak Switch Embedded Teaming gebruiken in plaats van deze klassieke teaming.

---
id: oefen-wsrv-tweede-dc
title: Oefenopdracht: Een tweede domeincontroller toevoegen aan een bestaand domein
category: oefenopdrachten
subcategory: active directory
description: Een extra DC wordt gepromoveerd en de gezondheid van het domein gecontroleerd.
kind: template
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Active Directory, DNS, PowerShell]
tags: [oefenopdracht, domeincontroller, promoveren, replicatie, dcdiag, active-directory]
wp: [B1-K1-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een tweede domeincontroller toevoegen zodat het domein redundant wordt, en je controleert of replicatie en DNS goed werken.

## Voorbereiding

Je hebt een werkende eerste domeincontroller (`DC01`, domein `lab.local`) en een tweede Windows Server-VM (`DC02`) met een vast IP-adres. Als DNS-server op `DC02` stel je het adres van `DC01` in. De klok van beide machines loopt gelijk.

## Opdracht

1. Controleer op `DC02` of je `lab.local` kunt opzoeken via DNS.
2. Voeg `DC02` toe aan het domein en herstart.
3. Installeer de rol Active Directory Domain Services.
4. Promoveer `DC02` tot extra domeincontroller met DNS. Je vult het herstelwachtwoord (DSRM) in als `<wachtwoord>`.
5. Controleer na de herstart de replicatie en de gezondheid van het domein.

## Voorbeeldcommando's

```powershell safe
Resolve-DnsName lab.local
```

```powershell change
Install-WindowsFeature AD-Domain-Services -IncludeManagementTools
Install-ADDSDomainController -DomainName "lab.local" -InstallDns -Credential (Get-Credential)
```

Het commando vraagt om het DSRM-wachtwoord. Voer het in als `<wachtwoord>`.

```powershell safe
Get-ADDomainController -Filter * | Select Name, IPv4Address, Site
repadmin /replsummary
dcdiag /q
```

## Controle achteraf

- `Get-ADDomainController -Filter *` toont beide domeincontrollers.
- `repadmin /replsummary` meldt 0 fouten bij beide controllers.
- `dcdiag /q` geeft geen of alleen verklaarbare meldingen.
- Als je `DC01` kort uitzet, kan een client nog steeds aanmelden en een naam opzoeken.
- Je kunt uitleggen waarom beide DC's ook elkaar als DNS-server moeten gebruiken.

---
id: oefen-sec-gpg-bestand
title: Oefenopdracht: Een bestand versleutelen en ondertekenen met GPG voor een medestudent
category: oefenopdrachten
subcategory: cryptografie
description: Publieke sleutels worden uitgewisseld en versleuteling en handtekening geverifieerd.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [GnuPG, Linux]
tags: [oefenopdracht, gpg, versleutelen, digitale-handtekening, publieke-sleutel, cryptografie]
wp: [B1-K1-W2]
status: general
source: GnuPG | https://gnupg.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert de werking van publieke en private sleutels in de praktijk: alleen de ontvanger kan het bestand lezen en de ontvanger kan zien dat jij de afzender bent.

## Voorbereiding

Je werkt samen met een medestudent op een Linux-VM met `gpg` (GnuPG). Gebruik een e-mailadres uit je lab, zoals `student1@lab.example`. Kies bij het aanmaken van de sleutel een wachtwoordzin en schrijf die niet in je documentatie.

## Opdracht

1. Maak een sleutelpaar aan.
2. Exporteer je publieke sleutel naar een bestand en geef dat aan je medestudent.
3. Importeer de publieke sleutel van je medestudent en controleer de vingerafdruk via een ander kanaal, bijvoorbeeld mondeling.
4. Maak een tekstbestand `bericht.txt` en versleutel en onderteken het voor je medestudent.
5. Ontvang het bestand van je medestudent, ontsleutel het en lees de handtekeningmelding.
6. Wijzig een teken in het versleutelde bestand en probeer opnieuw te ontsleutelen.

## Voorbeeldcommando's

```bash change
gpg --full-generate-key
gpg --armor --export student1@lab.example > student1.pub.asc
gpg --import student2.pub.asc
gpg --encrypt --sign --armor --recipient student2@lab.example bericht.txt
```

```bash safe
gpg --list-keys
gpg --fingerprint student2@lab.example
gpg --decrypt bericht.txt.asc
```

De uitvoer bij het ontsleutelen bevat `Good signature` als de handtekening klopt. Is de sleutel nog niet vertrouwd, dan staat er ook een waarschuwing dat de sleutel niet is gecertificeerd. Dat is normaal tot je de vingerafdruk hebt gecontroleerd.

## Controle achteraf

- Je medestudent kon het bestand ontsleutelen en zag `Good signature` met jouw sleutel.
- Een gewijzigd bestand mislukt bij het ontsleutelen.
- Je kunt uitleggen waarom je alleen de publieke sleutel deelt, nooit de private.
- Je hebt de vingerafdruk daadwerkelijk vergeleken en kunt zeggen waarom dat nodig is.

---
id: oefen-sec-tls-versies-nmap
title: Oefenopdracht: Ondersteunde TLS-versies en ciphers van een webserver controleren met nmap
category: oefenopdrachten
subcategory: netwerkbeveiliging
description: Met een nmap-script worden verouderde protocollen en zwakke ciphers opgespoord.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [nmap, TLS, Nginx]
tags: [oefenopdracht, nmap, tls, ciphers, webserver, ssl-enum-ciphers]
wp: [B1-K1-W2]
status: general
source: Nmap | https://nmap.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert vaststellen welke TLS-versies en ciphers een webserver aanbiedt en welke daarvan niet meer veilig zijn.

## Voorbereiding

Je hebt een eigen webserver in je lab met HTTPS op poort 443, bijvoorbeeld `192.168.56.20`, en een Linux-machine met `nmap`. Scan alleen systemen waarvoor je toestemming hebt.

## Opdracht

1. Controleer dat poort 443 open is.
2. Voer het script `ssl-enum-ciphers` uit tegen de poort.
3. Noteer per TLS-versie welke ciphers worden aangeboden en welke beoordeling ze krijgen.
4. Bepaal of de server TLS 1.0 of 1.1 nog toestaat.
5. Pas de serverconfiguratie aan zodat alleen TLS 1.2 en hoger wordt aangeboden en scan opnieuw.

## Voorbeeldcommando's

```bash safe
nmap -p 443 192.168.56.20
nmap -p 443 --script ssl-enum-ciphers 192.168.56.20
nmap -p 443 --script ssl-cert 192.168.56.20
```

In de uitvoer staat per protocol een lijst met ciphers met een letter voor de sterkte. Een zwakke cipher krijgt een lage letter en een waarschuwing. Staat TLSv1.0 of TLSv1.1 in de lijst, dan is de server nog niet goed ingesteld.

Voor Nginx stel je de toegestane protocollen in met de regel `ssl_protocols TLSv1.2 TLSv1.3;` in het serverblok. Herlaad daarna de server.

```bash change
sudo nginx -t
sudo systemctl reload nginx
```

## Controle achteraf

- Je hebt een lijstje van aangeboden TLS-versies voor en na de wijziging.
- Na de wijziging toont de scan geen TLSv1.0 en TLSv1.1 meer.
- Je kunt uitleggen waarom een oude client na de wijziging geen verbinding meer kan maken.
- Het certificaat uit `ssl-cert` is niet verlopen.

---
id: oefen-sec-greenbone-scan
title: Oefenopdracht: Een kwetsbaarheidsscan uitvoeren met Greenbone in een lab
category: oefenopdrachten
subcategory: kwetsbaarheden
description: Een labhost wordt gescand en het rapport op bevindingen en valse positieven beoordeeld.
kind: template
platform: Linux
difficulty: gevorderd
tech: [Greenbone, OpenVAS, Linux]
tags: [oefenopdracht, greenbone, openvas, kwetsbaarheidsscan, rapport, valse-positieven]
wp: [B1-K1-W2]
status: general
source: Greenbone | https://www.greenbone.net/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een kwetsbaarheidsscan uitvoeren en het rapport kritisch lezen: niet elke melding is een echt probleem.

## Voorbereiding

Je hebt Greenbone Community Edition draaiend in je lab (volg de installatie van de officiële documentatie) en een aparte doelmachine in hetzelfde labnetwerk, bijvoorbeeld een Ubuntu-VM met een webserver en SSH. Scan nooit systemen buiten je lab. Neem eerst een snapshot van de doelmachine, want scans kunnen diensten verstoren.

## Opdracht

1. Meld je aan op de webinterface van Greenbone en maak een doel met het IP-adres van de labhost.
2. Maak een scantaak met de scanconfiguratie Full and fast en start die.
3. Wacht tot de taak klaar is en open het rapport.
4. Sorteer de bevindingen op ernst (CVSS-score) en noteer de drie hoogste.
5. Controleer van elke bevinding op de doelmachine zelf of het klopt, bijvoorbeeld met de pakketversie.
6. Markeer minstens één bevinding als mogelijk vals positief en onderbouw dat.

## Voorbeeldcommando's

```bash safe
apt list --installed 2>/dev/null | grep -i openssh-server
apt-cache policy openssh-server
ss -tlnp
```

Een bevinding op basis van een versienummer kan vals positief zijn als de distributie de fix heeft teruggezet (backport) zonder het versienummer te veranderen.

## Controle achteraf

- Het rapport bevat het gescande IP-adres, de scandatum en de bevindingen met ernst.
- Je hebt van elk van de drie hoogste bevindingen aangegeven of die echt is, met bewijs van de doelmachine.
- Je kunt uitleggen wat een vals positief is en waarom handmatige controle nodig blijft.
- Je hebt een advies per echte bevinding: bijwerken, configuratie aanpassen of risico accepteren.

---
id: oefen-sec-biv-classificatie
title: Oefenopdracht: Een BIV-classificatie uitvoeren voor een bedrijfsapplicatie
category: oefenopdrachten
subcategory: informatiebeveiliging
description: Beschikbaarheid, integriteit en vertrouwelijkheid worden onderbouwd ingeschaald.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [BIV, Risicoanalyse]
tags: [oefenopdracht, biv, classificatie, beschikbaarheid, integriteit, vertrouwelijkheid]
wp: [B1-K1-W2]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een applicatie inschalen op beschikbaarheid, integriteit en vertrouwelijkheid (BIV) en elke keuze onderbouwen met een gevolg voor het bedrijf.

## Voorbereiding

Kies een bedrijfsapplicatie, bijvoorbeeld de webshop van een klein bedrijf met klantgegevens, bestellingen en betalingen via een externe betaaldienst. Gebruik de schaal laag, midden en hoog. Spreek van tevoren af wat die niveaus betekenen.

| Niveau | Beschikbaarheid | Integriteit | Vertrouwelijkheid |
|---|---|---|---|
| Laag | Uitval van meerdere dagen is te overbruggen | Fouten zijn eenvoudig te herstellen | Openbare of weinig gevoelige gegevens |
| Midden | Uitval van enkele uren geeft merkbare schade | Fouten geven beperkte schade | Interne of persoonsgegevens |
| Hoog | Uitval van minuten geeft grote schade | Fouten geven grote schade of juridische gevolgen | Zeer gevoelige gegevens |

## Opdracht

1. Beschrijf de applicatie in drie zinnen: doel, gebruikers en gegevens.
2. Bedenk per aspect (B, I en V) een concreet incident, bijvoorbeeld een dag uitval, een gewijzigd bedrag of een gelekt klantenbestand.
3. Schat het gevolg van elk incident in en kies een niveau.
4. Schrijf bij elk niveau een zin met de reden.
5. Noem per aspect één maatregel die bij dat niveau past, zoals een back-up, een logging van wijzigingen of versleuteling.

## Controle achteraf

- Je hebt voor alle drie de aspecten een niveau met een onderbouwing die naar een concreet gevolg verwijst.
- De hoogste classificatie bepaalt welke maatregelen verplicht zijn, en dat staat in je uitwerking.
- Je kunt uitleggen waarom de drie niveaus verschillen kunnen en waarom niet alles automatisch hoog hoeft te zijn.
- Een medestudent kan je uitleg volgen zonder je extra uitleg te vragen.

---
id: oefen-sec-serviceaccount-minimaal
title: Oefenopdracht: Een serviceaccount met minimale rechten inrichten voor een geplande taak
category: oefenopdrachten
subcategory: toegangsbeheer
description: Een taak draait onder een apart account met alleen de benodigde rechten.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, systemd, sudo]
tags: [oefenopdracht, serviceaccount, minimale-rechten, systemd, timer, toegangsbeheer]
wp: [B1-K1-W2]
status: general
source: systemd | https://systemd.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert een geplande taak draaien onder een eigen account dat niets meer kan dan nodig is, in plaats van onder root of je eigen account.

## Voorbereiding

Je hebt een Ubuntu- of Debian-VM met sudo-rechten. De taak schrijft elke dag een overzicht van het schijfgebruik naar `/var/lib/rapport`.

## Opdracht

1. Maak een systeemaccount zonder inlogshell en zonder wachtwoord.
2. Maak de map `/var/lib/rapport` en geef alleen dat account schrijfrechten.
3. Maak een script dat `df -h` naar een bestand in die map schrijft.
4. Maak een systemd-service met `User=rapportsvc` en een timer die dagelijks start.
5. Start de service handmatig en controleer het resultaat in het logboek.
6. Toon aan dat het account niet bij gevoelige bestanden kan.

## Voorbeeldcommando's

```bash change
sudo useradd --system --shell /usr/sbin/nologin --home-dir /var/lib/rapport --no-create-home rapportsvc
sudo mkdir -p /var/lib/rapport
sudo chown rapportsvc:rapportsvc /var/lib/rapport
sudo chmod 750 /var/lib/rapport
```

Inhoud van `/etc/systemd/system/rapport.service`:

```text
[Unit]
Description=Dagelijks schijfrapport

[Service]
Type=oneshot
User=rapportsvc
ExecStart=/bin/sh -c '/usr/bin/df -h > /var/lib/rapport/schijf.txt'
ProtectSystem=strict
ReadWritePaths=/var/lib/rapport
```

Inhoud van `/etc/systemd/system/rapport.timer`:

```text
[Unit]
Description=Dagelijks schijfrapport

[Timer]
OnCalendar=daily
Persistent=true

[Install]
WantedBy=timers.target
```

```bash change
sudo systemctl daemon-reload
sudo systemctl enable --now rapport.timer
sudo systemctl start rapport.service
```

```bash safe
systemctl list-timers rapport.timer
journalctl -u rapport.service -n 10
ls -l /var/lib/rapport
sudo -u rapportsvc cat /etc/shadow
```

## Controle achteraf

- `/var/lib/rapport/schijf.txt` bestaat en is eigendom van `rapportsvc`.
- De laatste opdracht geeft `Permission denied`.
- `systemctl list-timers` toont de volgende uitvoering.
- Je kunt uitleggen waarom een aparte account de schade beperkt als het script misbruikt wordt.
