---
id: oefen-lnx-gebruiker-aanmaken
title: Oefenopdracht: Gebruiker aanmaken en groepslidmaatschap controleren
category: oefenopdrachten
subcategory: Gebruikers en rechten
description: Oefen het aanmaken van een systeemgebruiker en controleer daarna de groepen en het login-account.
kind: template
platform: Linux (Debian/Ubuntu of RHEL)
difficulty: beginner
tech: [Linux, useradd, id]
tags: [oefenopdracht, oefening, gebruikers, groepen, useradd, passwd, beheer, linux-accounts]
labs: [Ubuntu Server 22.04 VM, Debian VM, Sudo-gebruiker op testsysteem]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een nieuwe gebruiker aanmaken, de groepen controleren en het account testen. Dit is de basis van elk toegangsbeheer op een Linux-server.

## De opdracht
1. Maak een testgebruiker aan met `sudo useradd -m -s /bin/bash oefenuser`.
2. Stel een wachtwoord in met `sudo passwd oefenuser` en noteer de stappen die je hebt gevolgd.
3. Controleer de uid, gid en groepen van de gebruiker.
4. Voeg de gebruiker toe aan de groep `users` met `sudo usermod -aG users oefenuser` en controleer het resultaat opnieuw.

```bash safe
id oefenuser
```

Verwijder de testgebruiker na afloop alleen op een testsysteem. Met `userdel -r` verwijder je ook de homemap, en dat kan niet ongedaan worden gemaakt.

## Beoordelingscriteria
- De gebruiker bestaat en heeft een homemap onder `/home`.
- De login-shell staat op `/bin/bash` en het wachtwoord is ingesteld.
- De groep `users` staat in de uitvoer van `id`.

## Verwachte uitkomst
De uitvoer van `id oefenuser` toont een uid, een gid en de groep `users`. De gebruiker kan inloggen met het ingestelde wachtwoord.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-bestandsrechten
title: Oefenopdracht: Bestandsrechten instellen met chmod en chown
category: oefenopdrachten
subcategory: Gebruikers en rechten
description: Oefen het lezen en aanpassen van bestandsrechten en eigenaarschap met chmod en chown in een eigen testmap.
kind: template
platform: Linux (Debian/Ubuntu of RHEL)
difficulty: beginner
tech: [Linux, chmod, chown]
tags: [oefenopdracht, oefening, bestandsrechten, chmod, chown, permissies, eigenaar, linux-beveiliging]
labs: [Ubuntu Server 22.04 VM, Testmap in homemap]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de rechtenstring lezen en passen die bij een bestand hoort, en je past de eigenaar en de modus aan. Werk altijd in een eigen testmap, niet in systeemmappen.

## De opdracht
1. Maak een testmap met `mkdir -p ~/oefen` en een testbestand met `echo "geheim" > ~/oefen/geheim.txt`.
2. Bekijk de rechten van het bestand en noteer de drie rechtenblokken voor eigenaar, groep en overig.
3. Zet de modus op 640 met `chmod 640 ~/oefen/geheim.txt`. Controleer daarna of anderen het bestand niet meer kunnen lezen.
4. Vergelijk de uitkomst met de vorige stap en beschrijf welke rechten er zijn verdwenen.

```bash change
chmod 640 ~/oefen/geheim.txt
```

Het aanpassen van de eigenaar met `chown` vraagt vaak sudo. Doe dit alleen op een testbestand, want een verkeerde eigenaar kan een programma laten falen.

## Beoordelingscriteria
- Je kunt de rechtenstring van `ls -l` correct uitleggen in lees-, schrijf- en uitvoerrechten.
- Het bestand heeft na de wijziging de modus `-rw-r-----`.
- Je beschrijft in je eigen woorden wat de octale waarde 640 betekent.

## Verwachte uitkomst
Het testbestand heeft de modus 640. De eigenaar kan lezen en schrijven, de groep alleen lezen en overige gebruikers hebben geen toegang.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-sudo-beleid
title: Oefenopdracht: Sudo-rechten controleren met visudo en sudo -l
category: oefenopdrachten
subcategory: Gebruikers en rechten
description: Oefen het controleren van sudo-regels en de syntaxis van het sudoers-bestand zonder het bestand zelf aan te passen.
kind: template
platform: Linux (Debian/Ubuntu of RHEL)
difficulty: gevorderd
tech: [Linux, sudo, visudo]
tags: [oefenopdracht, oefening, sudo, sudoers, visudo, privilege, beheer, linux-beveiliging]
labs: [Ubuntu Server 22.04 VM, Sudo-gebruiker op testsysteem, Testgebruiker oefenuser]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert welke sudo-rechten een gebruiker heeft en hoe je de syntaxis van het sudoers-bestand controleert. Een fout in dit bestand kan iedereen buitensluiten, dus je werkt alleen lezend.

## De opdracht
1. Controleer de sudo-rechten van je eigen account met `sudo -l`.
2. Controleer de sudo-rechten van de testgebruiker `oefenuser` met `sudo -l -U oefenuser`. Maak die gebruiker eerst aan als dat nog niet is gebeurd.
3. Controleer de syntaxis van alle sudoers-bestanden met `sudo visudo -c`.
4. Schrijf op welke commando's de gebruiker zonder wachtwoord mag uitvoeren, als die regel bestaat.

```bash safe admin
sudo visudo -c
```

Bewerk het sudoers-bestand nooit direct met een gewone editor. Gebruik altijd `visudo`, die de syntaxis controleert voordat hij opslaat.

## Beoordelingscriteria
- Je kunt het verschil uitleggen tussen `sudo -l` en `sudo -l -U <gebruiker>`.
- Je hebt de uitvoer van `visudo -c` gecontroleerd en het resultaat genoteerd.
- Je hebt zonder het sudoers-bestand te wijzigen de bevindingen beschreven.

## Verwachte uitkomst
`visudo -c` meldt dat het sudoers-bestand syntactisch correct is. Je weet welke rechten de testgebruiker heeft en je hebt geen wijzigingen gemaakt.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-accountverloop
title: Oefenopdracht: Accountverloop en wachtwoordbeleid controleren met chage
category: oefenopdrachten
subcategory: Gebruikers en rechten
description: Oefen het uitlezen van het wachtwoordbeleid en de verloopdatum van een gebruikersaccount met chage.
kind: template
platform: Linux (Debian/Ubuntu of RHEL)
difficulty: gemiddeld
tech: [Linux, chage, passwd]
tags: [oefenopdracht, oefening, wachtwoordbeleid, chage, accountverloop, gebruikers, beheer, linux-beveiliging]
labs: [Ubuntu Server 22.04 VM, Testgebruiker oefenuser, Sudo-gebruiker op testsysteem]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert het wachtwoordbeleid van een account uitlezen. Zo zie je wanneer een wachtwoord verloopt en wanneer een account is geblokkeerd.

## De opdracht
1. Zorg dat de testgebruiker `oefenuser` bestaat. Maak die anders aan met `sudo useradd -m oefenuser`.
2. Lees het huidige beleid uit met `sudo chage -l oefenuser`.
3. Noteer de waarden voor de laatste wijziging, het maximale aantal dagen en de waarschuwingstermijn.
4. Bepaal of het account over een jaar nog bruikbaar is op basis van de verloopdatum. Doe dit alleen met lezen, zonder het beleid te wijzigen.

```bash safe admin
sudo chage -l oefenuser
```

Het wijzigen van het beleid met `chage -M` of `chage -E` hoort bij een apart beheerproces. Doe dit niet zonder afspraak, want een account kan daardoor meteen onbruikbaar worden.

## Beoordelingscriteria
- Je kunt het verschil uitleggen tussen het verlopen van een wachtwoord en het verlopen van een account.
- Je hebt de vijf regels van de uitvoer van `chage -l` correct geïnterpreteerd.
- Je hebt het beleid gelezen zonder het te wijzigen.

## Verwachte uitkomst
Je hebt een overzicht van de wachtwoorddatums van de testgebruiker. Voor een nieuw account staat bij het maximum vaak "never", tenzij er een beleid is ingesteld.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-service-status
title: Oefenopdracht: Actieve services bekijken met systemctl
category: oefenopdrachten
subcategory: Services en systemd
description: Oefen het bekijken van draaiende services en hun status met systemctl, zonder iets te wijzigen.
kind: template
platform: Linux (systemd)
difficulty: beginner
tech: [Linux, systemd, systemctl]
tags: [oefenopdracht, oefening, systemd, systemctl, services, daemon, status, linux-beheer]
labs: [Ubuntu Server 22.04 VM, Systemd-service ssh]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert welke services op een systeem draaien en hoe je de status van één service bekijkt. Dit is de eerste controle bij elke storing.

## De opdracht
1. Toon alle draaiende services met de opdracht hieronder.
2. Kies één service uit de lijst en bekijk de status met `systemctl status <naam>`.
3. Noteer de waarden voor `Loaded`, `Active` en de laatste logregels die je ziet.
4. Controleer met `systemctl is-enabled <naam>` of de service bij het opstarten wordt geladen.

```bash safe
systemctl list-units --type=service --state=running
```

Op Debian en Ubuntu heet de SSH-service `ssh`, op RHEL `sshd`. Gebruik de naam uit de lijst, niet uit het geheugen.

## Beoordelingscriteria
- Je kunt de betekenis van `active (running)` en `enabled` uitleggen.
- Je hebt de status van een service gelezen zonder die te starten of te stoppen.
- Je noemt minstens één logregel die bij de status hoort.

## Verwachte uitkomst
Je hebt een lijst van draaiende services en de status van één gekozen service. Je kunt beschrijven of die service actief en ingeschakeld is.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-service-herstarten
title: Oefenopdracht: Service herstarten en het effect controleren
category: oefenopdrachten
subcategory: Services en systemd
description: Oefen het veilig herstarten van een testservice en het controleren van het resultaat in status en logboek.
kind: template
platform: Linux (systemd)
difficulty: gemiddeld
tech: [Linux, systemd, journalctl]
tags: [oefenopdracht, oefening, systemd, herstart, services, journalctl, storing, linux-beheer]
labs: [Ubuntu Server 22.04 VM, Testservice cron, Sudo-gebruiker op testsysteem]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een service herstarten en het effect controleren in de status en het journaal. Herstarten onderbreekt de service kort, dus doe dit alleen op een testsysteem of buiten productietijd.

## De opdracht
1. Kies een niet-kritieke testservice, bijvoorbeeld `cron` op Debian/Ubuntu of `crond` op RHEL.
2. Noteer de PID van de service met `systemctl show -p MainPID <naam>`.
3. Herstart de service met de opdracht hieronder.
4. Vergelijk de nieuwe PID met de oude en lees de laatste logregels van de service.

```bash change admin
sudo systemctl restart cron
```

Herstart nooit `sshd` of `ssh` op afstand zonder een tweede sessie open te houden. Anders kun je jezelf buitensluiten.

## Beoordelingscriteria
- Je noemt het verschil tussen `restart` en `reload` en wanneer je welke gebruikt.
- De PID is na de herstart veranderd, wat je controleert in de uitvoer.
- Je hebt de statusregel na de herstart beschreven.

## Verwachte uitkomst
De service draait weer met een nieuwe PID en de status is `active (running)`. Het journaal toont de stop- en startregels van de herstart.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-unit-bestand
title: Oefenopdracht: Unit-bestand van een service lezen met systemctl cat
category: oefenopdrachten
subcategory: Services en systemd
description: Oefen het lezen van een systemd unit-bestand en het herkennen van de secties Unit, Service en Install.
kind: template
platform: Linux (systemd)
difficulty: gemiddeld
tech: [Linux, systemd, systemctl]
tags: [oefenopdracht, oefening, systemd, unit-bestand, systemctl, drop-in, configuratie, linux-beheer]
labs: [Ubuntu Server 22.04 VM, Systemd-journald]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de opbouw van een systemd unit-bestand lezen. Zo begrijp je hoe een service start, stopt en herstart.

## De opdracht
1. Toon het unit-bestand van de service `systemd-journald` met de opdracht hieronder.
2. Zoek de sectie `[Unit]` en noteer de waarde van `Description`.
3. Zoek de sectie `[Service]` en noteer de waarden voor `ExecStart` en `Restart`.
4. Controleer met `systemctl show -p ExecStart systemd-journald` of de waarde klopt met wat je in het bestand las.

```bash safe
systemctl cat systemd-journald
```

Wijzig geen unit-bestanden in `/usr/lib/systemd/system`, want pakketbeheer overschrijft die bij een update. Aanpassingen horen in een drop-in map onder `/etc/systemd/system`.

## Beoordelingscriteria
- Je kunt uitleggen wat de secties `[Unit]`, `[Service]` en `[Install]` doen.
- Je weet het verschil tussen een unit-bestand en een drop-in override.
- Je hebt de waarde van `ExecStart` correct gelezen en vergeleken.

## Verwachte uitkomst
Je hebt het unit-bestand van de journal-service gelezen en kunt in je eigen woorden beschrijven hoe de service wordt gestart.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-opstarten-beheren
title: Oefenopdracht: Service bij opstarten in- en uitschakelen
category: oefenopdrachten
subcategory: Services en systemd
description: Oefen het controleren van het opstartgedrag van een service en het uitschakelen daarvan op een testsysteem.
kind: template
platform: Linux (systemd)
difficulty: gevorderd
tech: [Linux, systemd, systemctl]
tags: [oefenopdracht, oefening, systemd, enable, disable, opstarten, services, linux-beheer]
labs: [Ubuntu Server 22.04 VM, Testservice avahi-daemon, Sudo-gebruiker op testsysteem]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert of een service bij het opstarten van het systeem automatisch wordt geladen en hoe je dat gedrag wijzigt. Dit is relevant bij het opschonen van een server.

## De opdracht
1. Kies een testservice, bijvoorbeeld `avahi-daemon`, die je op een testsysteem kunt missen.
2. Controleer het opstartgedrag met de opdracht hieronder.
3. Schakel de service uit met `sudo systemctl disable --now avahi-daemon` en controleer de status opnieuw.
4. Zet de service weer aan met `sudo systemctl enable --now avahi-daemon` om het oorspronkelijke niveau te herstellen.

```bash safe
systemctl is-enabled avahi-daemon
```

Het commando met `disable --now` stopt de service direct en verwijdert het opstartgedrag. Doe dit niet op productiesystemen zonder afspraak, want andere programma's kunnen de service nodig hebben.

## Beoordelingscriteria
- Je onderscheidt `enabled`, `disabled` en `static` in de uitvoer.
- Je weet het verschil tussen `disable` en `stop`.
- Je hebt het oorspronkelijke opstartgedrag na de oefening hersteld.

## Verwachte uitkomst
Na de oefening staat de service weer op het oorspronkelijke niveau. Je kunt de wijziging en het herstel beschrijven met de uitvoer van `systemctl is-enabled`.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-ip-adressen
title: Oefenopdracht: IP-adressen en routes van een server bekijken
category: oefenopdrachten
subcategory: Netwerk en firewall
description: Oefen het lezen van netwerkinterfaces, ip-adressen en de standaardroute op een Linux-server.
kind: template
platform: Linux (Debian/Ubuntu of RHEL)
difficulty: beginner
tech: [Linux, ip, iproute2]
tags: [oefenopdracht, oefening, netwerk, ip-adres, routing, interfaces, iproute2, linux-netwerk]
labs: [Ubuntu Server 22.04 VM, Netwerkadapter met IP-adres, Standaardgateway]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de netwerkinterfaces, ip-adressen en routes van een server lezen met het commando `ip`. Dit is de eerste stap bij elke netwerkstoring.

## De opdracht
1. Toon alle interfaces met hun status en adressen in een korte weergave.
2. Noteer het ip-adres en het subnetmasker van de interface die je gebruikt voor het netwerk.
3. Toon de routeringstabel en zoek de standaardroute, die begint met `default`.
4. Controleer of de standaardgateway in dezelfde subnet ligt als het eigen ip-adres.

```bash safe
ip -br addr
```

Gebruik `ip` in plaats van het oude `ifconfig`, dat op veel moderne systemen niet meer aanwezig is. Het commando `ip route` toont de routes zonder iets te wijzigen.

## Beoordelingscriteria
- Je kunt de status `UP` of `DOWN` van een interface uitleggen.
- Je hebt de standaardroute correct gevonden en de gateway genoemd.
- Je onderscheidt een lokaal adres van een routeerbaar adres.

## Verwachte uitkomst
Je hebt een overzicht van de interfaces, hun adressen en de standaardgateway. Je kunt uitleggen via welke interface verkeer naar het internet gaat.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-open-poorten
title: Oefenopdracht: Luisterende poorten controleren met ss
category: oefenopdrachten
subcategory: Netwerk en firewall
description: Oefen het vinden van open luisterpoorten en het koppelen daarvan aan het proces dat ze gebruikt.
kind: template
platform: Linux (Debian/Ubuntu of RHEL)
difficulty: gemiddeld
tech: [Linux, ss, iproute2]
tags: [oefenopdracht, oefening, poorten, ss, luisteren, netwerk, beveiliging, linux-netwerk]
labs: [Ubuntu Server 22.04 VM, Testservice met luisterpoort, Sudo-gebruiker op testsysteem]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert welke poorten op een server open staan en welk programma erop luistert. Een onverwachte luisterpoort is vaak het eerste teken van een beveiligingsprobleem.

## De opdracht
1. Toon alle luisterende TCP-poorten met de opdracht hieronder.
2. Noteer het poortnummer, het adres waarop wordt geluisterd en de naam van het proces.
3. Bepaal voor elke poort of die bij een verwachte service hoort.
4. Schrijf op welke poort je zou willen sluiten, zonder dat je de poort nu sluit.

```bash safe admin
sudo ss -tlnp
```

Zonder sudo ziet `ss` alleen de processen van je eigen account. Dit verschil kan een poort met een ontbrekende procesnaam opleveren.

## Beoordelingscriteria
- Je kunt het verschil uitleggen tussen `0.0.0.0` en `127.0.0.1` als luisteradres.
- Je hebt elke luisterpoort gekoppeld aan een verwacht of onverwacht proces.
- Je hebt de opdracht uitgevoerd zonder de firewall of services te wijzigen.

## Verwachte uitkomst
Je hebt een lijst van luisterende poorten met de bijbehorende processen. Je kunt aanwijzen welke poorten van buitenaf bereikbaar zijn.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-ufw-regels
title: Oefenopdracht: UFW-firewallregels controleren op Ubuntu
category: oefenopdrachten
subcategory: Netwerk en firewall
description: Oefen het lezen van de UFW-status en de regels op een Ubuntu-systeem, zonder de firewall te wijzigen.
kind: template
platform: Ubuntu (UFW)
difficulty: gemiddeld
tech: [Linux, UFW, iptables]
tags: [oefenopdracht, oefening, ufw, firewall, poorten, regels, ubuntu, linux-beveiliging]
labs: [Ubuntu Server 22.04 VM, UFW-firewall, Sudo-gebruiker op testsysteem]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de actieve UFW-regels lezen en begrijpen welk verkeer wordt toegestaan en geblokkeerd. UFW is een beheerlaag bovenop de firewall van de kernel.

## De opdracht
1. Controleer of UFW actief is met de opdracht hieronder.
2. Noteer het standaardbeleid voor inkomend en uitgaand verkeer.
3. Noteer welke poorten zijn toegestaan en vergelijk die met de uitkomst van de vorige oefening.
4. Beschrijf één regel die je zou toevoegen en waarom, maar voer die regel nog niet uit.

```bash safe admin
sudo ufw status verbose
```

Het uitschakelen van UFW of het resetten van de regels met `ufw reset` verwijdert alle bescherming. Voer dat alleen uit na een bewuste afweging en een bevestiging van de beheerder.

## Beoordelingscriteria
- Je kunt het standaardbeleid `deny (incoming)` uitleggen.
- Je hebt de toegestane poorten gekoppeld aan services uit de vorige oefening.
- Je hebt de status gelezen zonder de regels te wijzigen.

## Verwachte uitkomst
Je hebt de actieve UFW-status en de regels overgenomen. Je kunt aangeven welke poorten bewust openstaan.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-firewalld-zones
title: Oefenopdracht: firewalld-zone en services controleren op RHEL
category: oefenopdrachten
subcategory: Netwerk en firewall
description: Oefen het lezen van de actieve firewalld-zone, toegestane services en poorten op een RHEL- of Rocky-systeem.
kind: template
platform: RHEL/Rocky (firewalld)
difficulty: gevorderd
tech: [Linux, firewalld, firewall-cmd]
tags: [oefenopdracht, oefening, firewalld, zones, firewall-cmd, rhel, netwerk, linux-beveiliging]
labs: [RHEL 9 of Rocky Linux VM, firewalld-service, Sudo-gebruiker op testsysteem]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de actieve firewalld-zone lezen en begrijpen welke services en poorten daarin zijn toegestaan. Op RHEL en Rocky gebruikt men firewalld in plaats van UFW.

## De opdracht
1. Toon de standaardzone met `sudo firewall-cmd --get-default-zone`.
2. Toon alle instellingen van de actieve zone met de opdracht hieronder.
3. Noteer de toegestane services en de poorten in de lijst.
4. Leg uit waarom het verschil tussen `--permanent` en een tijdelijke regel belangrijk is bij een herstart.

```bash safe admin
sudo firewall-cmd --list-all
```

Een wijziging met `--add-service` of `--remove-service` zonder `--permanent` geldt alleen tot de volgende reload. Voer wijzigingen alleen uit na overleg, want een verkeerde regel kan remote toegang blokkeren.

## Beoordelingscriteria
- Je kunt de functie van een zone in firewalld uitleggen.
- Je hebt de toegestane services en poorten correct afgelezen.
- Je weet het verschil tussen een tijdelijke en een permanente regel.

## Verwachte uitkomst
Je hebt een overzicht van de actieve zone en de toegestane services en poorten. Je kunt uitleggen welke instellingen na een herstart behouden blijven.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-journal-filteren
title: Oefenopdracht: Journal filteren op unit, prioriteit en tijd
category: oefenopdrachten
subcategory: Logboeken en storing
description: Oefen het filteren van het systemd-journaal op een service, een tijdsbereik en een fouttype.
kind: template
platform: Linux (systemd)
difficulty: gemiddeld
tech: [Linux, journalctl, systemd]
tags: [oefenopdracht, oefening, journalctl, logboek, systemd, filteren, storing, linux-logging]
labs: [Ubuntu Server 22.04 VM, Testservice cron, Systemd-journaal]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert het systemd-journaal gericht doorzoeken op een service en een tijdsbereik. Zo vind je snel de regels die bij een storing horen.

## De opdracht
1. Toon de fouten van het huidige opstartmoment met de opdracht hieronder.
2. Filter het journaal op de service `cron` of `crond` van het afgelopen uur met `sudo journalctl -u cron --since "1 hour ago" --no-pager`.
3. Noteer het tijdstip van de eerste regel met een foutmelding, als die er is.
4. Beschrijf in twee zinnen wat de gevonden regels betekenen.

```bash safe admin
sudo journalctl -p err -b --no-pager
```

Gebruik `--no-pager` in scripts, anders wacht het commando op een invoer. Het journaal kan groot worden, dus begrens je zoekopdracht altijd met een tijd of een prioriteit.

## Beoordelingscriteria
- Je kunt het verschil uitleggen tussen `-u`, `-p` en `--since`.
- Je hebt het journaal gefilterd zonder dat je alle regels hoefde te lezen.
- Je hebt de betekenis van de gevonden foutregels beschreven.

## Verwachte uitkomst
Je hebt een gefilterde lijst met fouten van het opstartmoment. Je kunt het tijdstip en de bron van de eerste fout noemen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-schijf-vol
title: Oefenopdracht: Schijfgebruik nagaan bij een storing
category: oefenopdrachten
subcategory: Logboeken en storing
description: Oefen het controleren van vrije schijfruimte en het vinden van de grootste mappen bij een volle schijf.
kind: template
platform: Linux (Debian/Ubuntu of RHEL)
difficulty: beginner
tech: [Linux, df, du]
tags: [oefenopdracht, oefening, schijfruimte, df, du, storing, logbestanden, linux-beheer]
labs: [Ubuntu Server 22.04 VM, Logbestanden in /var/log, Sudo-gebruiker op testsysteem]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de vrije ruimte op de schijven lezen en de mappen vinden die de meeste ruimte gebruiken. Een volle schijf is een veelvoorkomende oorzaak van vastgelopen services.

## De opdracht
1. Toon het schijfgebruik van alle bestandssystemen in een leesbaar formaat.
2. Noteer het percentage gebruik van de partitie waarop `/` of `/var` staat.
3. Zoek met `sudo du -sh /var/log` hoeveel ruimte de logbestanden gebruiken.
4. Bepaal op basis van de uitkomst of er een logrotatie of opruiming nodig is. Verwijder nog geen bestanden.

```bash safe
df -h
```

Verwijder nooit logbestanden om ruimte vrij te maken zonder te weten welk proces ze nog gebruikt. Een verwijderd bestand dat nog open is, geeft geen ruimte terug.

## Beoordelingscriteria
- Je onderscheidt het gebruik per bestandssysteem van het gebruik per map.
- Je hebt het percentage gebruik correct gelezen en genoteerd.
- Je hebt een oorzaak voorgesteld zonder bestanden te verwijderen.

## Verwachte uitkomst
Je hebt een overzicht van de schijfruimte en de grootste logmap. Je kunt aangeven of de schijf vol dreigt te raken en welke map daarvoor verantwoordelijk is.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-logbericht-maken
title: Oefenopdracht: Eigen logbericht schrijven en terugvinden
category: oefenopdrachten
subcategory: Logboeken en storing
description: Oefen het schrijven van een testbericht naar het systeemlogboek met logger en het terugvinden ervan in het journaal.
kind: template
platform: Linux (systemd)
difficulty: beginner
tech: [Linux, logger, journalctl]
tags: [oefenopdracht, oefening, logger, journalctl, syslog, logboek, testbericht, linux-logging]
labs: [Ubuntu Server 22.04 VM, Logger-commando, Sudo-gebruiker op testsysteem]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert zelf een bericht in het systeemlogboek plaatsen en het daarna terugvinden. Zo begrijp je hoe logberichten een tag krijgen waarmee je ze kunt filteren.

## De opdracht
1. Schrijf een testbericht met de tag `oefening` met de opdracht hieronder.
2. Zoek het bericht terug met `sudo journalctl -t oefening -n 5 --no-pager`.
3. Noteer het tijdstip en de hostnaam die in de logregel staan.
4. Beschrijf waarom een unieke tag handig is bij het zoeken naar een storing.

```bash change admin
logger -t oefening "Testbericht van de oefenopdracht"
```

Het commando `logger` schrijft echt naar het logboek. Gebruik alleen een duidelijke testtekst, zodat niemand het bericht voor een echte storing aanziet.

## Beoordelingscriteria
- Het testbericht staat in de uitvoer van `journalctl` met de juiste tag.
- Je kunt uitleggen wat de optie `-t` doet.
- Je hebt de tijd en hostnaam correct genoteerd.

## Verwachte uitkomst
Het journaal toont de logregel met je testtekst en de tag `oefening`. Je weet hoe je zo'n bericht vindt in een groter logbestand.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-inlogpogingen
title: Oefenopdracht: Recente inlogpogingen nagaan met last
category: oefenopdrachten
subcategory: Logboeken en storing
description: Oefen het lezen van de inloggeschiedenis van een server met last en het herkennen van ongewone inlogmomenten.
kind: template
platform: Linux (Debian/Ubuntu of RHEL)
difficulty: gemiddeld
tech: [Linux, last, journalctl]
tags: [oefenopdracht, oefening, inloggeschiedenis, last, beveiliging, ssh, logboek, linux-beveiliging]
labs: [Ubuntu Server 22.04 VM, SSH-server, Sudo-gebruiker op testsysteem]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de recente inlogsessies van een server lezen en opvallende momenten herkennen. Dit is een eerste controle bij een vermoeden van ongeautoriseerde toegang.

## De opdracht
1. Toon de tien laatste inlogsessies met de opdracht hieronder.
2. Noteer per regel de gebruiker, de terminal en het tijdstip.
3. Zoek naar inlogs op ongewone tijden of van onbekende bronadressen.
4. Controleer met `sudo journalctl -u ssh --since today --no-pager` of er mislukte inlogpogingen zijn, op Debian en Ubuntu.

```bash safe
last -n 10
```

Een inlogsessie in deze lijst is niet automatisch verdacht. Vergelijk altijd met de werkafspraken en de andere logbronnen voordat je een conclusie trekt.

## Beoordelingscriteria
- Je kunt het verschil uitleggen tussen de uitvoer van `last` en `lastb`.
- Je hebt de tien sessies gelezen en minstens één beschrijving per regel gemaakt.
- Je hebt een onderscheid gemaakt tussen normaal en opvallend gedrag.

## Verwachte uitkomst
Je hebt een overzicht van de laatste inlogsessies en de mislukte pogingen. Je kunt aangeven of er iets opvalt dat verder onderzoek verdient.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-tar-archief
title: Oefenopdracht: Tar-archief maken en de inhoud controleren
category: oefenopdrachten
subcategory: Back-up en cron
description: Oefen het maken van een gecomprimeerd tar-archief van een testmap en het controleren van de inhoud daarvan.
kind: template
platform: Linux (Debian/Ubuntu of RHEL)
difficulty: beginner
tech: [Linux, tar, gzip]
tags: [oefenopdracht, oefening, back-up, tar, archief, compressie, herstel, linux-beheer]
labs: [Ubuntu Server 22.04 VM, Testmap met bestanden, Tar en gzip]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een back-up maken van een map in een gecomprimeerd archief en controleren of de inhoud compleet is. Een back-up is pas bruikbaar als je weet dat hij leesbaar is.

## De opdracht
1. Maak een testmap met `mkdir -p ~/oefen/bron` en zet er twee testbestanden in.
2. Maak een archief met `tar -czf ~/oefen/backup.tar.gz -C ~/oefen bron`.
3. Toon de inhoud van het archief zonder het uit te pakken.
4. Vergelijk het aantal bestanden in het archief met het aantal in de bronmap.

```bash safe
tar -tzf ~/oefen/backup.tar.gz
```

Pak een archief nooit uit op een productiemap zonder eerst de inhoud te controleren. Een archief met absolute paden kan bestaande bestanden overschrijven.

## Beoordelingscriteria
- Je kunt de opties `-c`, `-z`, `-f` en `-t` van tar benoemen.
- Het aantal bestanden in het archief komt overeen met de bronmap.
- Je hebt het archief gecontroleerd zonder het uit te pakken.

## Verwachte uitkomst
Het archief bestaat en de lijst met bestanden toont alle testbestanden uit de bronmap. Je kunt het archief later met `tar -xzf` herstellen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-rsync-droogloop
title: Oefenopdracht: Synchronisatie met rsync testen met een droogloop
category: oefenopdrachten
subcategory: Back-up en cron
description: Oefen het controleren van een rsync-synchronisatie met de optie dry-run voordat er bestanden worden gekopieerd.
kind: template
platform: Linux (Debian/Ubuntu of RHEL)
difficulty: gemiddeld
tech: [Linux, rsync, ssh]
tags: [oefenopdracht, oefening, rsync, back-up, droogloop, synchronisatie, bestanden, linux-beheer]
labs: [Ubuntu Server 22.04 VM, Rsync-pakket, Lege doelmap]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een synchronisatie met rsync eerst als droogloop uitvoeren. Zo zie je welke bestanden worden gekopieerd of verwijderd, zonder dat er iets verandert.

## De opdracht
1. Maak twee testmappen aan: `~/oefen/bron` met enkele bestanden en `~/oefen/doel` die leeg is.
2. Voer de droogloop uit met de opdracht hieronder en noteer welke bestanden worden overgenomen.
3. Controleer dat `~/oefen/doel` nog leeg is, want de droogloop kopieert niets.
4. Leg uit wat de trailing slash achter `bron/` betekent voor het resultaat.

```bash safe
rsync -av --dry-run ~/oefen/bron/ ~/oefen/doel/
```

Zonder `--dry-run` kopieert rsync echt. Met de optie `--delete` worden bestanden in het doel verwijderd die niet in de bron staan, dus gebruik die optie alleen na een droogloop.

## Beoordelingscriteria
- Je hebt de droogloop uitgevoerd en de lijst met bestanden genoteerd.
- Je hebt bevestigd dat het doel na de droogloop ongewijzigd is.
- Je kunt uitleggen wat `--delete` doet en wanneer dat gevaarlijk is.

## Verwachte uitkomst
De uitvoer toont welke bestanden rsync zou kopiëren, en de doelmap blijft leeg. Je kunt de echte synchronisatie daarna met vertrouwen uitvoeren.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-cron-taak
title: Oefenopdracht: Cron-taak bekijken en de planning begrijpen
category: oefenopdrachten
subcategory: Back-up en cron
description: Oefen het lezen van geplande taken met crontab en het begrijpen van de vijf tijdvelden van een cron-regel.
kind: template
platform: Linux (Debian/Ubuntu of RHEL)
difficulty: gemiddeld
tech: [Linux, cron, crontab]
tags: [oefenopdracht, oefening, cron, crontab, planning, geautomatiseerd, taken, linux-beheer]
labs: [Ubuntu Server 22.04 VM, Crontab van gebruiker, Systeemmap /etc/cron.d]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de geplande taken van een gebruiker lezen en de vijf tijdvelden van een cron-regel correct interpreteren. Dit is nodig om back-ups en onderhoudstaken te controleren.

## De opdracht
1. Toon de geplande taken van je eigen account met de opdracht hieronder.
2. Zoek de systeemtaken in `/etc/crontab` en de mappen `/etc/cron.d` met `ls /etc/cron.d`.
3. Schrijf de regel `30 2 * * 1` om in een zin. Let op de volgorde: minuut, uur, dag, maand, weekdag.
4. Bepaal of een taak dagelijks, wekelijks of maandelijks draait op basis van de regel.

```bash safe
crontab -l
```

Gebruik `crontab -e` alleen als je wijzigingen wilt maken, want dat opent een editor. Een kapotte regel kan de hele planning stilleggen, dus controleer elke wijziging met `crontab -l` direct na het opslaan.

## Beoordelingscriteria
- Je kunt de vijf tijdvelden van een cron-regel correct benoemen en uitleggen.
- Je hebt de systeemtaken gevonden en onderscheiden van de gebruikerstaken.
- Je hebt de regel `30 2 * * 1` juist omgezet naar een zin.

## Verwachte uitkomst
Je hebt een overzicht van de geplande taken van je account en de systeemmap. Je kunt per taak aangeven wanneer die draait.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-lnx-checksum-controle
title: Oefenopdracht: Checksums maken en een back-up verifiëren
category: oefenopdrachten
subcategory: Back-up en cron
description: Oefen het maken van een SHA-256-checksum van een back-upbestand en het later controleren op onverwachte wijzigingen.
kind: template
platform: Linux (Debian/Ubuntu of RHEL)
difficulty: beginner
tech: [Linux, sha256sum, tar]
tags: [oefenopdracht, oefening, checksum, sha256sum, integriteit, back-up, verificatie, linux-beheer]
labs: [Ubuntu Server 22.04 VM, Testarchief van tar-oefening, Sha256sum-pakket]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert met een checksum controleren of een back-upbestand onveranderd en compleet is. Een back-up zonder controle kan stil beschadigd raken zonder dat je het merkt.

## De opdracht
1. Maak een checksum van het archief uit de tar-oefening en sla die op in een bestand: `sha256sum ~/oefen/backup.tar.gz > ~/oefen/checksums.txt`.
2. Controleer de checksum direct met de opdracht hieronder. De uitvoer moet `OK` tonen.
3. Maak een kopie van het archief en controleer de kopie met dezelfde checksumlijst. De uitkomst moet ook `OK` zijn.
4. Beschrijf wat er gebeurt als de kopie per ongeluk is afgekapt, en welke melding je dan verwacht.

```bash safe
sha256sum -c ~/oefen/checksums.txt
```

Een checksum bewijst alleen dat het bestand gelijk is aan het moment waarop de checksum is gemaakt. Bewaar de checksumlijst daarom op een andere plek dan het archief zelf.

## Beoordelingscriteria
- Je kunt uitleggen wat een SHA-256-checksum wel en niet garandeert.
- De controle geeft `OK` voor het origineel en voor de kopie.
- Je hebt beschreven welke melding een beschadigd bestand geeft.

## Verwachte uitkomst
De checksumcontrole geeft `OK` voor elk gecontroleerd bestand. Je kunt de integriteit van een back-up aantonen met de checksumlijst.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.
