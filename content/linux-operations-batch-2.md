---
id: linux-os-release-hostinventaris
title: Linux-distributie en kernelversie betrouwbaar inventariseren
category: linux
subcategory: Systeeminformatie
description: Legt release- en kernelinformatie vast zonder distributiegegevens uit namen af te leiden.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, os-release, uname]
tags: [inventaris, distributie, kernel]
status: general
source: Linux man-pages project uname | https://man7.org/linux/man-pages/man1/uname.1.html | general | 2026-12-01
---
## Inventaris

Gebruik `/etc/os-release` als machineleesbare identificatie van de distributie en `uname` voor de actieve kernel. Bewaar ook het tijdstip en de hostnaam bij een supportmelding; een kernelversie alleen vertelt niet welke updates of repositories actief zijn.

```bash safe
cat /etc/os-release
uname -r
hostnamectl
```

De inhoud van `os-release` is bedoeld voor shellachtige key/value-consumenten, maar voer het bestand niet uit als shellcode. Vergelijk bij een incident de release, kernel, architectuur en pakketbron met de ondersteunde configuratie van de leverancier.

> [!LET OP] Containers kunnen een andere gebruikersruimte tonen dan de hostkernel. Noteer daarom ook of de opdracht op de host of in een container is uitgevoerd.

---
id: linux-shell-startbestanden-diagnose
title: Bash-startbestanden onderzoeken bij afwijkende omgevingsvariabelen
category: linux
subcategory: Shellbeheer
description: Onderscheidt login- en interactieve Bash-sessies wanneer PATH of andere variabelen afwijken.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Bash, Linux]
tags: [bash, environment, path]
status: general
source: GNU Bash Reference Manual startup files | https://www.gnu.org/software/bash/manual/html_node/Bash-Startup-Files.html | general | 2026-12-01
---
## Vergelijk sessies

Een opdracht kan in een terminal wel werken en via SSH, cron of een service falen omdat die processen andere shell-startbestanden en omgevingsvariabelen gebruiken. Vergelijk eerst `id`, `printf '%s\n' "$SHELL"`, `printf '%s\n' "$PATH"` en de manier waarop het proces gestart is.

Bash leest verschillende bestanden voor login-shells en interactieve niet-login-shells. Systeemwijde bestanden en bestanden in de home-directory kunnen elkaar aanvullen of overschrijven. Zoek naar dubbele exports en paden die alleen voor een interactieve sessie gelden.

```bash safe
bash --login -c 'printf "%s\n" "$PATH"'
bash -c 'printf "%s\n" "$PATH"'
```

Wijzig niet meteen globale profielbestanden. Test een correctie eerst voor één gebruiker en start daarna een nieuwe sessie; een bestaande shell neemt een aangepast bestand niet automatisch opnieuw op.

---
id: linux-umask-nieuwe-bestanden
title: umask beoordelen voor nieuw aangemaakte bestanden
category: linux
subcategory: Rechtenbeheer
description: Verklaart hoe de umask standaardrechten begrenst voor nieuwe bestanden en mappen.
kind: concept
platform: Linux
difficulty: beginner
tech: [Linux, Bash, permissions]
tags: [umask, bestandsrechten, beveiliging]
status: general
source: Linux man-pages project umask | https://man7.org/linux/man-pages/man2/umask.2.html | general | 2026-12-01
---
## Effect controleren

De umask haalt rechtenbits weg uit de maximale rechten die een programma aanvraagt. Een umask van `027` laat bijvoorbeeld doorgaans geen schrijfrecht voor de groep en geen rechten voor anderen toe; het exacte resultaat hangt ook af van de rechten die het programma vraagt.

```bash safe
umask
umask -S
```

Test het gedrag in een tijdelijke directory en controleer de werkelijk gemaakte rechten met `stat`. Zet de umask niet als snelle oplossing om als een applicatie expliciet te ruime rechten vraagt: onderzoek dan de applicatieconfiguratie en de eigenaar/groep.

Een proces erft zijn umask van het proces dat het start. Een instelling in een interactieve shell beïnvloedt dus niet automatisch systemd-services, cron-taken of andere gebruikers. Beheer die context op de plek waar het proces wordt gestart en documenteer de impact op gedeelde bestanden.

---
id: linux-account-verloop-chage
title: Accountverloop en wachtwoordveroudering met chage beoordelen
category: linux
subcategory: Gebruikersbeheer
description: Controleert vervaldatums en wachtwoordbeleid voordat een accountvergrendeling wordt aangepast.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, chage]
tags: [accounts, wachtwoordbeleid, chage]
status: general
source: Linux man-pages project chage | https://man7.org/linux/man-pages/man1/chage.1.html | general | 2026-12-01
---
## Eerst uitlezen

Een melding over een verlopen account kan afkomstig zijn van accountverval, wachtwoordveroudering, een centrale identiteitsbron of een applicatiebeleid. Bekijk de lokale instellingen zonder ze te wijzigen:

```bash safe admin
sudo chage -l gebruikersnaam
```

Vergelijk de uitvoer met het goedgekeurde beleid en de gegevensbron voor die gebruiker. Gebruik `chage` alleen voor lokale accounts; LDAP, Active Directory of een andere identity provider kan eigen regels afdwingen.

Pas een datum of maximumleeftijd alleen aan met goedkeuring van de accountbeheerder. Een expiratie opheffen kan een bewust beveiligingsbeleid omzeilen. Leg vast wie de wijziging heeft aangevraagd, wat de tijdelijke einddatum is en hoe de oorspronkelijke instelling wordt hersteld.

> [!VERIFIEER] Opties en accountbeleid kunnen per distributie en PAM-configuratie verschillen. Controleer de lokale man-page en organisatieprocedure.

---
id: linux-getent-nss-accountlookup
title: Gebruikers- en groepsresolutie met getent diagnosticeren
category: linux
subcategory: Identiteit
description: Controleert of een naam via de ingestelde Name Service Switch-bronnen wordt gevonden.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, NSS, getent]
tags: [nss, ldap, gebruikers]
status: general
source: Linux man-pages project getent | https://man7.org/linux/man-pages/man1/getent.1.html | general | 2026-12-01
---
## Naam naar identiteit herleiden

`getent` vraagt de door NSS geconfigureerde bronnen op, zoals lokale bestanden of een directorydienst. Daarmee test je dezelfde resolutielaag die veel programma's gebruiken, in plaats van alleen `/etc/passwd` te bekijken.

```bash safe
getent passwd gebruikersnaam
getent group groepsnaam
id gebruikersnaam
```

Ontbreekt een resultaat, vergelijk dan de naam exact, controleer `/etc/nsswitch.conf` en onderzoek de logs of status van de gebruikte identity-provider. `id` laat de effectieve groepslidmaatschappen zien die op dat moment worden opgelost.

Een succesvolle lookup bewijst niet dat aanmelden of applicatietoegang werkt. PAM, accountverval, SSH-regels, directorybereikbaarheid en toegangsbeleid kunnen afzonderlijk blokkeren. Vermijd het handmatig toevoegen van een directorygebruiker aan lokale accountbestanden; dat creëert conflicterende identiteiten.

---
id: linux-mktemp-veilige-tijdelijke-bestanden
title: Tijdelijke bestanden veilig aanmaken met mktemp
category: linux
subcategory: Shellbeheer
description: Vermindert naamconflicten en voorspelbare tijdelijke paden in scripts.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, Bash, mktemp]
tags: [tempfiles, scripting, permissions]
status: general
source: GNU Coreutils manual mktemp | https://www.gnu.org/software/coreutils/manual/html_node/mktemp-invocation.html | general | 2026-12-01
---
## Uniek pad gebruiken

Maak in scripts een tijdelijk bestand of een tijdelijke map met een door `mktemp` gegenereerde naam. Schrijf niet rechtstreeks naar een voorspelbaar pad zoals `/tmp/rapport.tmp`: een ander proces kan dat pad eerder aanmaken of vervangen.

```bash safe
tmpdir=$(mktemp -d)
printf '%s\n' "$tmpdir"
```

Laat het script het teruggegeven pad gebruiken en ruim het alleen op als het binnen het script is aangemaakt. Valideer paden voordat je opruimt; een fout in variabele-expansie kan anders een breder pad raken. Geef tijdelijke bestanden geen gevoelige inhoud tenzij opslaglocatie, toegang en opruiming passend zijn.

Voor een script dat onverwacht wordt afgebroken, kan een `trap` de map opruimen bij normale exit en signalen. Test ook het foutpad: opruimen mag de oorspronkelijke foutcode niet verbergen en mag geen bestanden buiten de aangemaakte tijdelijke map verwijderen.

---
id: linux-checksum-bestandsintegriteit
title: Bestandsintegriteit controleren met SHA-256-checksums
category: linux
subcategory: Bestandsbeheer
description: Vergelijkt een bestand met een vertrouwde checksumbron en legt de herkomst vast.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, sha256sum]
tags: [checksums, integriteit, downloads]
status: general
source: GNU Coreutils manual sha2 utilities | https://www.gnu.org/software/coreutils/manual/html_node/sha2-utilities.html | general | 2026-12-01
---
## Verifiëren

Een hash helpt vaststellen of de bytes van een bestand overeenkomen met een eerder bekende waarde. Bereken de hash lokaal en vergelijk die met een checksum die via een vertrouwd, onafhankelijk kanaal is gepubliceerd.

```bash safe
sha256sum bestand.iso
```

Een checksum naast hetzelfde downloadbestand beschermt niet tegen een aanvaller die beide vervangt. Gebruik daarom waar beschikbaar ook de handtekening- of verificatiemethode van de leverancier. Een overeenkomst zegt alleen dat de bytes matchen; ze bewijst niet op zichzelf dat de software veilig of afkomstig van de juiste uitgever is.

Voor meerdere bestanden kan een manifest worden gebruikt, maar behandel dat manifest als invoer: controleer paden en herkomst voordat je verificatie uitvoert. Bewaar de verwachte checksum en de bronlocatie in het wijzigings- of incidentdossier.

---
id: linux-find-bestandssysteemgrens
title: Zoekacties begrenzen tot één bestandssysteem met find -xdev
category: linux
subcategory: Bestandsbeheer
description: Voorkomt dat een inventarisatie onbedoeld andere aangekoppelde volumes doorzoekt.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, find]
tags: [find, mounts, inventaris]
status: general
source: Linux man-pages project find | https://man7.org/linux/man-pages/man1/find.1.html | general | 2026-12-01
---
## Zoekbereik kiezen

Een zoekopdracht vanaf `/` kan procfs, netwerkshares en andere volumes meenemen. Dat vertraagt de inventarisatie en kan onverwachte resultaten geven. `find -xdev` voorkomt dat de opdracht afdaalt naar directories op een ander device dan het startpad.

```bash safe
find /var -xdev -type f -name '*.log' -print
```

De optie begrenst het device, niet altijd de organisatorische grens die je bedoelt: bind mounts en filesystemindeling spelen mee. Bekijk daarom eerst de mounts en test op een klein pad. Voeg acties zoals `-delete`, `-exec` of verplaatsen pas toe nadat de gevonden set is beoordeeld.

Gebruik `-print` voor de eerste controle en behandel bestandsnamen met spaties of regeleinden zorgvuldig als resultaten naar andere tools gaan. Raadpleeg de documentatie van de lokale `find`-implementatie; GNU find en BSD-varianten kunnen opties verschillen.

---
id: linux-open-verwijderde-bestanden-lsof
title: Ruimteverlies door verwijderde maar geopende bestanden onderzoeken
category: linux
subcategory: Opslagdiagnose
description: Herkent processen die nog ruimte vasthouden nadat een log- of databestand is verwijderd.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, lsof, filesystem]
tags: [schijf-vol, logs, lsof]
status: general
source: lsof project manual | https://github.com/lsof-org/lsof/blob/master/Lsof.8 | general | 2026-12-01
---
## Bestand nog open

Een proces houdt een bestanddescriptor open nadat de directory-entry is verwijderd. `df` kan dan meer ruimte als gebruikt tonen dan `du` kan vinden. Zoek naar open verwijderde bestanden en noteer proces, gebruiker, bestandssysteem en grootte.

```bash safe admin
sudo lsof +L1
```

Beëindig niet automatisch het proces. Bepaal eerst of het bestand veilig kan worden vrijgegeven, bijvoorbeeld door de dienst gecontroleerd te laten heropenen of opnieuw te starten tijdens een goedgekeurd venster. Een database of actieve applicatie kan gegevens in het open bestand hebben.

Vergelijk de betreffende mount met `df -h` en de directorygroottes. Als een restart niet kan, escaleren naar de service-eigenaar en leg de impact vast. Na een gecontroleerde oplossing hoort de vrije ruimte op de mount opnieuw te worden gemeten.

---
id: linux-proces-fd-inventariseren
title: File descriptors van een Linux-proces onderzoeken
category: linux
subcategory: Procesdiagnose
description: Helpt socket-, log- en bestandsgebruik van een proces te onderzoeken zonder het te wijzigen.
kind: command
platform: Linux
difficulty: gevorderd
tech: [Linux, procfs, lsof]
tags: [processen, file-descriptors, diagnose]
status: general
source: Linux man-pages project proc_pid_fd | https://man7.org/linux/man-pages/man5/proc_pid_fd.5.html | general | 2026-12-01
---
## Inventariseren

Een proces opent descriptors voor bestanden, sockets, pipes en andere kernelobjecten. Een oplopend aantal kan wijzen op een lek, maar een hoge waarde kan ook normaal zijn voor een server. Leg eerst PID, dienst, tijdstip en belasting vast.

```bash safe
ls -l /proc/1234/fd
lsof -p 1234
```

Vervang `1234` door de juiste PID. Controleer eigenaarschap en commandoregel zodat je niet per ongeluk een ander proces onderzoekt na PID-hergebruik. Vergelijk het aantal descriptors op verschillende momenten en zoek naar herhaaldelijk groeiende paden of sockettypes.

Lees de uitkomst als diagnose, niet als reden om descriptors handmatig te sluiten. Het beëindigen of herstarten van een proces kan actieve transacties of verbindingen verbreken. Gebruik bij een vermoedelijk lek de monitoring en documentatie van de applicatie-eigenaar.

---
id: linux-systemd-unit-override
title: Systemd-unit veilig aanpassen met een drop-in override
category: linux
subcategory: Systemd
description: Past een lokale service-instelling aan zonder het pakketbestand in /usr/lib te wijzigen.
kind: procedure
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd, Linux]
tags: [systemd, override, configuratie]
status: general
source: systemd.unit manual | https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html | general | 2026-12-01
---
## Drop-in gebruiken

Pas een vendor-unit niet rechtstreeks aan in `/usr/lib/systemd/system`; een pakketupdate kan die wijziging overschrijven. Bekijk eerst de effectieve unit en noteer de bestaande waarde.

```bash safe admin
systemctl cat voorbeeld.service
systemctl show voorbeeld.service --property=FragmentPath,DropInPaths
```

Gebruik `systemctl edit voorbeeld.service` om een drop-in te maken. Sommige lijsten, zoals `ExecStart`, vereisen een lege toewijzing voordat een nieuwe waarde wordt gezet. Controleer daarom de semantiek van de specifieke directive voordat je deze overschrijft.

Na opslaan laad je systemd opnieuw en inspecteer je de samengevoegde unit. Herstart de service pas tijdens een toegestaan venster en controleer status en logs. Verwijder een override met de beheertool wanneer de wijziging vervalt; laat geen verborgen tijdelijke configuratie achter.

---
id: linux-systemd-unit-validatie
title: Systemd-unitbestanden statisch valideren vóór activering
category: linux
subcategory: Systemd
description: Vangt syntaxis- en dependencyproblemen op voordat een aangepaste unit wordt gestart.
kind: command
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, Linux]
tags: [systemd, validatie, services]
status: general
source: systemd-analyze manual | https://www.freedesktop.org/software/systemd/man/latest/systemd-analyze.html | general | 2026-12-01
---
## Controleren vóór gebruik

Controleer een nieuwe of gewijzigde unit voordat je deze activeert. Statische controle kan veel bekende syntaxis- en configuratiefouten signaleren, maar bewijst niet dat het programma zelf start of gezond blijft.

```bash safe admin
sudo systemd-analyze verify /etc/systemd/system/voorbeeld.service
systemd-analyze security voorbeeld.service
```

Controleer daarna met `systemctl cat` of systemd het verwachte bestand en de eventuele drop-ins samenvoegt. Na `daemon-reload` kun je de unit gecontroleerd starten in een testvenster en `systemctl status` plus `journalctl -u` beoordelen.

Behandel beveiligingsscores als aanwijzingen, niet als automatische goedkeuring. Een beperking kan een applicatie onbruikbaar maken of slechts schijnveiligheid bieden als de unit elders privileges krijgt. Leg wijzigingen en terugval vast.

---
id: linux-systemd-service-restartbeleid
title: Herstartbeleid van een systemd-service beoordelen
category: linux
subcategory: Systemd
description: Onderscheidt automatische herstarts, startlimieten en een proces dat direct opnieuw faalt.
kind: troubleshooting
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, Linux]
tags: [restart, systemd, incident]
status: general
source: systemd.service manual | https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html | general | 2026-12-01
---
## Herstartlus onderzoeken

Een service kan door `Restart=` opnieuw worden gestart, maar startlimieten kunnen herhaalde pogingen blokkeren. Bekijk de effectieve unitconfiguratie, exitstatus en logs vóór je een startlimiet reset of een service herhaald start.

```bash safe admin
systemctl show voorbeeld.service --property=Restart,RestartUSec,StartLimitBurst,StartLimitIntervalUSec
systemctl status voorbeeld.service
journalctl -u voorbeeld.service --since '-30 min' --no-pager
```

Zoek naar een ontbrekend bestand, verkeerde gebruiker, afhankelijkheid, configuratiefout of externe resource die de applicatie direct laat stoppen. Verander niet alleen de limiet: een hogere limiet kan een crash-loop en belasting verlengen.

Na een oorzaakgerichte correctie test je één gecontroleerde start en observeer je de status. Stem herstelgedrag af met de eigenaar van de workload, vooral bij stateful processen.

---
id: linux-systemd-service-timeout
title: Systemd-starttimeout analyseren bij trage services
category: linux
subcategory: Systemd
description: Onderzoekt of een starttimeout door systeemdruk, afhankelijkheden of applicatiegedrag ontstaat.
kind: troubleshooting
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd, Linux]
tags: [timeout, startup, systemd]
status: general
source: systemd.service manual | https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html | general | 2026-12-01
---
## Oorzaak lokaliseren

Een timeout betekent dat systemd de service niet binnen de ingestelde tijd als gestart zag. Het kan een applicatieprobleem zijn, maar ook een trage mount, DNS, dependency of resourceverzadiging.

```bash safe admin
systemctl status voorbeeld.service
journalctl -b -u voorbeeld.service --no-pager
systemd-analyze critical-chain voorbeeld.service
```

Vergelijk de starttijd met eerdere boots, de afhankelijkheden en andere services die tegelijk starten. Controleer ook of `Type=` past bij hoe het proces gereed meldt; een verkeerde readiness-aanname kan een gezonde service als mislukt laten lijken.

Verhoog `TimeoutStartSec=` pas nadat de oorzaak en gewenste maximale opstarttijd zijn vastgesteld. Een langere timeout kan herstel vertragen en een fout verbergen. Test een override in een gecontroleerd venster en documenteer hoe die wordt teruggedraaid.

---
id: linux-systemd-dependency-graph
title: Systemd-afhankelijkheden en startvolgorde inspecteren
category: linux
subcategory: Systemd
description: Maakt onderscheid tussen required, wanted en geordende dependencies van een unit.
kind: reference
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd, Linux]
tags: [dependencies, boot, systemd]
status: general
source: systemd.unit manual | https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html | general | 2026-12-01
---
## Relaties lezen

Systemd-dependencies bepalen zowel of een andere unit wordt meegenomen als de volgorde waarin units starten. `Wants=` en `Requires=` beschrijven relaties; `After=` en `Before=` leggen ordening vast. Een ordering directive trekt op zichzelf geen dependency naar binnen.

```bash safe
systemctl list-dependencies voorbeeld.service
systemctl show voorbeeld.service --property=Requires,Wants,After,Before
```

Bij bootproblemen onderzoek je de volledige keten en de actieve toestand van afhankelijkheden. Vertrouw niet op een zelfbedachte lineaire volgorde: systemd kan units parallel starten als er geen orderingrelatie is.

Voeg geen dependencies toe als workaround zonder te bepalen welke beschikbaarheid echt vereist is. Een overmatige `Requires=`-relatie kan een service blokkeren bij een niet-kritische afhankelijkheid; gebruik de juiste relatie en test ook het verlies van die dependency.

---
id: linux-journalctl-boot-selectie
title: Journald-logs per boot en tijdvenster vergelijken
category: linux
subcategory: Logging
description: Beperkt journalonderzoek tot één boot of tijdsperiode voor reproduceerbare incidentanalyse.
kind: command
platform: Linux met systemd
difficulty: beginner
tech: [systemd, journalctl, Linux]
tags: [journalctl, boot, logging]
status: general
source: journalctl manual | https://www.freedesktop.org/software/systemd/man/latest/journalctl.html | general | 2026-12-01
---
## Gerichte logselectie

Een onbeperkte logdump is lastig te vergelijken. Toon eerst de beschikbare boots, kies daarna de relevante boot en beperk de uitvoer tot de incidentperiode of unit.

```bash safe admin
journalctl --list-boots
journalctl -b -1 --since '2026-12-01 09:00' --until '2026-12-01 10:00' --no-pager
journalctl -u voorbeeld.service -b --no-pager
```

De index `-b -1` verwijst naar de vorige boot en is alleen bruikbaar als journald die logs heeft bewaard. Neem tijdzone en klokstatus mee in het dossier; een verkeerde systeemtijd kan de volgorde vertekenen.

Bij exports kunnen persoonsgegevens, tokens of interne hostnamen in logs staan. Deel alleen de relevante regels via het goedgekeurde incidentkanaal en pas het bewaarbeleid toe.

---
id: linux-systemd-journal-persistentie
title: Controleren of journald-logs reboot-overstijgend bewaard blijven
category: linux
subcategory: Logging
description: Controleert journalopslaglocatie, persistentie en bewaarbeleid zonder logs te wissen.
kind: troubleshooting
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, journald, Linux]
tags: [journald, persistent, logs]
status: general
source: journald.conf manual | https://www.freedesktop.org/software/systemd/man/latest/journald.conf.html | general | 2026-12-01
---
## Opslag controleren

Als eerdere boots niet zichtbaar zijn, kan journald vluchtige opslag gebruiken, kan de map ontbreken of kunnen logs volgens beleid zijn geroteerd. Controleer de runtime en configuratie voordat je bestanden aanmaakt of instellingen wijzigt.

```bash safe admin
journalctl --list-boots
journalctl --disk-usage
systemd-analyze cat-config systemd/journald.conf
```

Persistente opslag gebruikt doorgaans `/var/log/journal`, maar distributies kunnen afwijkende defaults toepassen. Een wijziging kan schijfgebruik verhogen; bepaal daarom ook quota, retentie en monitoring. Wis of vacuum logs niet tijdens incidentrespons zonder bewaarplicht en bewijsbehoud te controleren.

Na goedgekeurde configuratie moet journald opnieuw worden geladen of gestart volgens de lokale procedure. Verifieer vervolgens dat nieuwe logs op de bedoelde plek verschijnen en na een testreboot nog beschikbaar zijn.

---
id: linux-nmcli-connection-inventaris
title: NetworkManager-verbindingen met nmcli inventariseren
category: linux
subcategory: Netwerkbeheer
description: Leest actieve verbindingen, apparaten en profielinstellingen uit vóór netwerkwijzigingen.
kind: command
platform: Linux met NetworkManager
difficulty: beginner
tech: [NetworkManager, nmcli, Linux]
tags: [nmcli, netwerk, inventaris]
status: general
source: NetworkManager nmcli documentation | https://networkmanager.pages.freedesktop.org/NetworkManager/NetworkManager/nmcli.html | general | 2026-12-01
---
## Status vastleggen

Gebruik `nmcli` om de actieve verbindingen en beheerde apparaten te bekijken. Noteer het actieve profiel voordat je IP-, route- of DNS-instellingen wijzigt.

```bash safe
nmcli general status
nmcli device status
nmcli connection show --active
nmcli connection show 'profielnaam'
```

Een opgeslagen profiel kan anders zijn dan de effectieve instellingen als DHCP, VPN-software of een andere netwerkmanager ingrijpt. Vergelijk profiel, device en runtime-adres. Pas geen profiel op afstand aan zonder console- of out-of-band-herstelroute: een fout kan de SSH-sessie verbreken.

Bewaar geen `--show-secrets`-uitvoer in een ticket. Maak vóór wijzigingen een export of noteer de bestaande waarden volgens het lokale wijzigingsproces.

---
id: linux-ip-route-get-diagnose
title: Linux-routekeuze controleren met ip route get
category: linux
subcategory: Netwerkdiagnose
description: Bepaalt welk interface, bronadres en gateway de kernel voor een doel kiest.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, iproute2]
tags: [routing, ip, netwerkdiagnose]
status: general
source: iproute2 ip manual | https://man7.org/linux/man-pages/man8/ip.8.html | general | 2026-12-01
---
## Route voor een bestemming

De routetabel toont regels, maar `ip route get` vraagt de kernel welke route bij een concrete bestemming wordt geselecteerd. Dit maakt fouten door bronadres, policy routing of meerdere interfaces beter zichtbaar.

```bash safe
ip route get 203.0.113.10
ip rule show
ip route show table all
```

Gebruik een testadres dat past bij het incident; het documentatieadres hierboven is alleen een voorbeeld. Controleer in de uitvoer het gekozen device, next hop en bronadres en vergelijk dat met de verwachte netwerkroute.

De opdracht test routekeuze, niet of de gateway of bestemming bereikbaar is. Combineer de uitkomst met interface-status, firewallregels en een goedgekeurde connectiviteitstest. Wijzig routes niet op afstand zonder hersteltoegang.

---
id: linux-neighbor-cache-arp
title: Linux-neighborcache voor IPv4 en IPv6 onderzoeken
category: linux
subcategory: Netwerkdiagnose
description: Controleert opgeloste link-layer-adressen wanneer lokale verbindingen naar een subnetgenoot falen.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, iproute2, ARP, NDP]
tags: [neighbor-cache, arp, ndp]
status: general
source: iproute2 ip-neighbour manual | https://man7.org/linux/man-pages/man8/ip-neighbour.8.html | general | 2026-12-01
---
## Neighborstatus bekijken

De neighborcache koppelt IP-adressen op het lokale netwerk aan link-layer-adressen. Een onvolledige of verouderde entry kan passen bij een VLAN-, kabel-, wifi- of endpointprobleem.

```bash safe
ip neigh show
ip -6 neigh show
```

Controleer het juiste interface en subnet, en vergelijk met een recente bereikbaarheidstest. Een entry in `FAILED` of `INCOMPLETE` vertelt dat adresresolutie niet is voltooid; dit bewijst niet waar in het pad het probleem zit.

Verwijder cache-items niet als eerste diagnose: de entry kan opnieuw verschijnen en de oorspronkelijke toestand gaat verloren. Verzamel eerst tijdstip, interface, doeladres en relevante switch- of accesspointgegevens. Pas daarna kan een gerichte flush of herverbinding worden getest.

---
id: linux-tcpdump-capture-beperken
title: Netwerkcapture op Linux beperken met tcpdump-filters
category: linux
subcategory: Netwerkdiagnose
description: Legt alleen het benodigde verkeer vast en beperkt impact en blootstelling van payloadgegevens.
kind: command
platform: Linux
difficulty: gevorderd
tech: [Linux, tcpdump]
tags: [pcap, diagnose, privacy]
status: general
source: tcpdump manual | https://www.tcpdump.org/manpages/tcpdump.1.html | general | 2026-12-01
---
## Capture met scope

Een pakketcapture kan wachtwoorden, sessietokens, persoonsgegevens en interne adressering bevatten. Leg vooraf doel, interface, filter, duur en opslaglocatie vast. Gebruik een zo nauw mogelijke capturefilter en volg het privacy- en incidentbeleid.

```bash safe admin
sudo tcpdump -ni eth0 -c 100 host 203.0.113.10
```

Gebruik een afgesproken doeladres en vervang de voorbeeldinterface. `-c` begrenst het aantal pakketten, niet noodzakelijk de tijd of de omvang bij grote pakketten. Een beperkte snaplen kan payloadverzameling verminderen, maar moet passen bij de diagnose.

Schrijf captures alleen naar een toegankelijke, goedgekeurde locatie met beperkte rechten. Verwijder of deel ze niet automatisch. Beoordeel pcap-bestanden als gevoelige gegevens en registreer wie ze heeft ontvangen.

---
id: linux-dig-dns-recordtypen
title: Specifieke DNS-recordtypen met dig onderzoeken
category: linux
subcategory: DNS-diagnose
description: Vergelijkt A-, AAAA-, MX- en TXT-antwoorden met een expliciet gekozen DNS-server.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, dig, DNS]
tags: [dns, dig, records]
status: general
source: BIND 9 dig manual | https://bind9.readthedocs.io/en/latest/manpages.html#dig-dns-lookup-utility | general | 2026-12-01
---
## Vraagstelling expliciet maken

Vraag het recordtype dat bij de storing hoort en vergelijk de standaardresolver met een goedgekeurde referentieserver. Een antwoord kan verschillen door caching, split DNS, delegation of een verkeerd gekozen resolver.

```bash safe
dig voorbeeld.invalid A
dig voorbeeld.invalid AAAA
dig voorbeeld.invalid MX
dig @192.0.2.53 voorbeeld.invalid TXT
```

Gebruik echte domeinnamen en een toegestane DNS-server; de voorbeeldadressen zijn gereserveerd voor documentatie. Noteer status, antwoordsectie, TTL en server. `NXDOMAIN`, `SERVFAIL` en een leeg antwoord hebben verschillende oorzaken.

Een succesvolle query bewijst niet dat de applicatie de juiste resolver gebruikt of dat netwerkverkeer naar de bestemming slaagt. Vergelijk daarom ook de resolverconfiguratie van de host en de applicatielaag.

---
id: linux-openssl-certificaat-expiratie
title: TLS-certificaatgeldigheid vanaf Linux controleren
category: linux
subcategory: TLS-diagnose
description: Toont certificaatonderwerp, uitgever en geldigheidsvenster om een expiratieprobleem te isoleren.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [OpenSSL, TLS, Linux]
tags: [tls, certificaat, openssl]
status: general
source: OpenSSL s_client documentation | https://docs.openssl.org/3.5/man1/openssl-s_client/ | general | 2026-12-01
---
## Certificaatketen bekijken

Een TLS-fout kan ontstaan door een verlopen certificaat, ontbrekende tussenliggende CA, verkeerde hostnaam, onjuiste klok of een afwijkend certificaat op een load balancer. Inspecteer de serverpresentatie en vergelijk die met de hostname die de client gebruikt.

```bash safe
openssl s_client -connect voorbeeld.invalid:443 -servername voorbeeld.invalid -showcerts
```

Let op het `notBefore`- en `notAfter`-venster en op de verificatiestatus. SNI is van belang wanneer één adres meerdere certificaten serveert. Gebruik geen `-verify_return_error`-omzeiling als oplossing; herstel de keten of vertrouwensconfiguratie.

De voorbeeldhost is een placeholder. Voer geen test uit tegen systemen buiten je beheerbevoegdheid. Sla de volledige handshake niet in een openbaar ticket op als daarin interne namen of certificaatinformatie staat.

---
id: linux-curl-tls-validatie-diagnose
title: HTTPS-verbinding met curl diagnosticeren zonder TLS-validatie uit te zetten
category: linux
subcategory: TLS-diagnose
description: Onderscheidt DNS-, TCP-, certificaat- en HTTP-fouten in een clientverbinding.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [curl, HTTPS, TLS]
tags: [curl, tls, certificaten]
status: general
source: curl manual | https://curl.se/docs/manpage.html | general | 2026-12-01
---
## Foutlaag scheiden

Gebruik verbose output om te zien of een verzoek stopt bij naamresolutie, TCP-verbinding, TLS-handshake of HTTP-response. Noteer host, tijdstip en proxy-instellingen.

```bash safe
curl --verbose --connect-timeout 5 --max-time 20 https://voorbeeld.invalid/
```

Verwijder certificaatvalidatie niet met `-k` of `--insecure` als permanente workaround. Controleer de systeemklok, CA-bundel, certificaatketen en hostnaam; gebruik een tijdelijke uitzondering alleen als een goedgekeurde diagnose dat vereist en maak die niet herbruikbaar in scripts.

Een HTTP-foutcode betekent dat TLS al ver genoeg kwam om een HTTP-respons te ontvangen. Behandel die als applicatie- of proxyvraagstuk en deel geen `Authorization`-headers of cookies in commandologs.

---
id: linux-rsync-dry-run-sync
title: Rsync-wijzigingen eerst simuleren met dry-run
category: linux
subcategory: Bestandsbeheer
description: Laat zien welke bestanden een synchronisatie zou aanpassen voordat de echte overdracht start.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, rsync]
tags: [rsync, backup, dry-run]
status: general
source: rsync manual | https://rsync.samba.org/ftp/rsync/rsync.1.html | general | 2026-12-01
---
## Plan controleren

Controleer bron, doel, trailing slash en uitsluitingen voordat je synchroniseert. Een trailing slash verandert welke directorystructuur in het doel terechtkomt. Gebruik eerst `--dry-run` en inspecteer de lijst met geplande acties.

```bash safe
rsync -av --dry-run /bron/ beheer@doel:/backup/bron/
```

De opdracht hierboven simuleert, maar verandert de bron of bestemming niet. Voeg opties zoals `--delete` pas toe als de richting en gewenste verwijderingen expliciet zijn goedgekeurd; ook in combinatie met een dry-run moet de uiteindelijke uitvoer worden beoordeeld.

Na de echte overdracht controleer je exitstatus, log en een representatieve set bestanden. Rsync vervangt geen applicatiebewuste back-up voor databases of andere veranderende datasets.

---
id: linux-tar-archief-inhoud-controleren
title: Tar-archieven inspecteren vóór uitpakken
category: linux
subcategory: Back-up en herstel
description: Beoordeelt archiefinhoud en paden voordat bestanden op een doelsysteem worden neergezet.
kind: procedure
platform: Linux
difficulty: beginner
tech: [Linux, tar]
tags: [tar, backup, restore]
status: general
source: GNU tar manual listing archives | https://www.gnu.org/software/tar/manual/html_node/list.html | general | 2026-12-01
---
## Eerst inhoud bekijken

Een archief kan absolute of onverwachte paden, permissies en links bevatten. Bekijk de inhoud voordat je deze uitpakt en controleer of het archief uit een vertrouwde bron komt.

```bash safe
tar -tf backup.tar
tar -tvf backup.tar
```

Kies een lege, beperkte doelmap voor een eerste hersteltest. Controleer eigenaars, rechten, symbolische links en totale omvang voordat je bestanden naar een live locatie kopieert. Pak een onbekend archief niet als root uit in `/`.

Vergelijk na extractie bestanden of checksums met de back-upregistratie. Een succesvol uitpakken bewijst niet dat de back-up applicatieconsistent is of volledig herstelbaar. Documenteer het herstelpunt en test periodiek met een representatieve restore.

---
id: linux-apt-pakketversie-policy
title: APT-kandidaatversie en repositoryprioriteit beoordelen
category: linux
subcategory: Pakketbeheer
description: Toont welke pakketversie APT zou selecteren en uit welke repository die afkomstig is.
kind: command
platform: Debian en Ubuntu
difficulty: beginner
tech: [APT, Debian, Ubuntu]
tags: [apt, versie, repository]
status: general
source: Debian apt-cache manual | https://manpages.debian.org/apt-cache | general | 2026-12-01
---
## Versiebeleid controleren

Voordat je een pakket installeert of bijwerkt, controleer je de geïnstalleerde versie, kandidaatversie en beschikbare bronnen. Dit helpt onverwachte repositorymixen, pinning of een ontbrekende release te herkennen.

```bash safe
apt-cache policy pakketnaam
apt-cache madison pakketnaam
```

Bekijk daarna de repositoryconfiguratie en distributierelease. Voer geen installatie uit alleen omdat een hogere versie zichtbaar is; controleer compatibiliteit, changelog, herkomst en afhankelijkheden.

`apt-cache policy` toont wat de huidige lokale metadata aangeeft. Als die verouderd is, kan het resultaat afwijken van de repositorystatus. Ververs pakketlijsten alleen volgens de lokale change- en netwerkprocedure en controleer eventuele proxy- of mirrorproblemen.

---
id: linux-pakket-bestandseigenaar
title: Achterhalen welk Debian- of RPM-pakket een bestand levert
category: linux
subcategory: Pakketbeheer
description: Koppelt een executable of configuratiebestand aan het geïnstalleerde pakket dat het beheert.
kind: command
platform: Debian, Ubuntu, RHEL en afgeleiden
difficulty: beginner
tech: [dpkg, rpm, Linux]
tags: [pakketten, bestanden, inventaris]
status: general
source: Debian dpkg-query manual | https://manpages.debian.org/dpkg-query | general | 2026-12-01
---
## Bestandseigenaar opzoeken

Een bestand onder `/usr` kan door een pakket worden beheerd. Zoek de pakketregistratie voordat je het bestand handmatig wijzigt of verwijdert.

```bash safe
dpkg-query -S /usr/bin/voorbeeld
rpm -qf /usr/bin/voorbeeld
```

Gebruik op Debian-achtige systemen `dpkg-query`; op RPM-gebaseerde distributies `rpm`. Een zelfgebouwd bestand, containerbestand of bestand buiten de pakketdatabase kan geen eigenaar opleveren. Controleer dan de installatieprocedure of configuration-managementbron.

Als een pakket eigenaar is, bekijk je de pakketversie en leverancier en gebruik je de pakketbeheerder voor reparatie of verwijdering. Handmatig wijzigen kan bij een upgrade worden teruggezet en maakt de host anders dan de geregistreerde toestand.

---
id: linux-dnf-transaction-history
title: DNF-transactiegeschiedenis onderzoeken vóór pakketrollback
category: linux
subcategory: Pakketbeheer
description: Koppelt een pakketregressie aan een eerdere DNF-transactie zonder blind rollback uit te voeren.
kind: troubleshooting
platform: RHEL en RPM-afgeleiden
difficulty: gemiddeld
tech: [DNF, RPM, Linux]
tags: [dnf, history, rollback]
status: general
source: DNF command reference | https://dnf.readthedocs.io/en/latest/command_ref.html | general | 2026-12-01
---
## Transactie bekijken

Als een dienst na een update faalt, bepaal eerst welke transactie en pakketten veranderden. Leg de huidige toestand vast en vergelijk die met het wijzigingsvenster en de pakketlogs.

```bash safe admin
sudo dnf history list
sudo dnf history info 42
```

Vervang `42` door het werkelijke transactie-ID. Een history-actie kan afhankelijkheden terugdraaien of een downgrade uitvoeren die niet meer beschikbaar of veilig is. Controleer repositories, configuratie en impact voordat je `undo` of `rollback` gebruikt.

Voer herstel uit met goedkeuring en een herstelplan. Verifieer na een wijziging de pakketversies, servicegezondheid en applicatiefunctionaliteit. Bewaar de transactie-uitvoer in het wijzigingsdossier.

---
id: linux-apt-dpkg-log-tijdlijn
title: Pakketwijzigingen reconstrueren uit APT- en dpkg-logs
category: linux
subcategory: Pakketbeheer
description: Gebruikt lokale pakketlogs om installaties en upgrades aan een incidenttijdlijn te koppelen.
kind: troubleshooting
platform: Debian en Ubuntu
difficulty: gemiddeld
tech: [APT, dpkg, Linux]
tags: [apt, dpkg, incidenttijdlijn]
status: general
source: Debian dpkg log documentation | https://wiki.debian.org/Teams/Dpkg/FAQ | general | 2026-12-01
---
## Tijdlijn opbouwen

Pakketlogs kunnen laten zien wanneer installaties, verwijderingen en configuratiestappen zijn uitgevoerd. Controleer zowel de APT-history als de dpkg-log en noteer welke tijdzone de host gebruikte.

```bash safe
less /var/log/apt/history.log
less /var/log/dpkg.log
```

Gearchiveerde logs kunnen gecomprimeerd zijn en worden volgens retentiebeleid verwijderd. Als logbestanden ontbreken, raadpleeg gecentraliseerde logging en configuration management. De aanwezigheid van een transactie bewijst niet dat de applicatie de wijziging heeft gebruikt of dat de wijziging de oorzaak is.

Behandel logregels als bewijs: maak bij een incident een goedgekeurde kopie voordat rotatie of opruiming plaatsvindt. Deel geen hostinformatie buiten de incidentgroep.

---
id: linux-firewalld-zone-inventaris
title: Firewalld-actieve zones en toegewezen interfaces inventariseren
category: linux
subcategory: Firewallbeheer
description: Controleert welke interfaces en services door de actieve firewalld-configuratie worden geraakt.
kind: command
platform: Linux met firewalld
difficulty: gemiddeld
tech: [firewalld, Linux]
tags: [firewall, zones, inventaris]
status: general
source: firewalld documentation | https://firewalld.org/documentation/ | general | 2026-12-01
---
## Runtimeconfiguratie bekijken

Firewalld koppelt netwerkinterfaces en bronnen aan zones; een toegestane service in de verkeerde zone helpt het verkeer niet. Bekijk eerst de actieve zones en de bijbehorende interface- en service-instellingen.

```bash safe admin
sudo firewall-cmd --get-active-zones
sudo firewall-cmd --list-all-zones
```

Vergelijk runtimeconfiguratie met de permanente configuratie en met de interface die de route daadwerkelijk gebruikt. Een verschil kan na reload of reboot zichtbaar worden.

Wijzig firewallregels niet via een brede `--add-port`-workaround zonder bron, bestemming, protocol en duur te bepalen. Gebruik het changeproces, test vanuit de juiste zone en zorg voor consoleherstel wanneer je remote beheert.

---
id: linux-firewalld-runtime-permanent
title: Firewalld-runtime en permanente configuratie uit elkaar houden
category: linux
subcategory: Firewallbeheer
description: Voorkomt dat een tijdelijke regel verdwijnt of een onbeproefde permanente regel actief wordt.
kind: concept
platform: Linux met firewalld
difficulty: gemiddeld
tech: [firewalld, Linux]
tags: [runtime, permanent, firewall]
status: general
source: firewalld documentation runtime versus permanent | https://firewalld.org/documentation/configuration/runtime-versus-permanent.html | general | 2026-12-01
---
## Twee configuratielagen

Firewalld kan runtimewijzigingen direct toepassen en permanente configuratie bewaren voor reloads en herstarts. Een regel kan dus nu werken en later verdwijnen, of permanent zijn ingesteld maar nog niet in runtime actief zijn.

```bash safe admin
sudo firewall-cmd --list-all
sudo firewall-cmd --permanent --list-all
```

Vergelijk de twee weergaven voordat je een incident afsluit. Pas eerst de bedoelde runtimeconfiguratie gecontroleerd toe en test de verbinding. Leg daarna dezelfde wijziging permanent vast als dat is goedgekeurd.

Een `--reload` kan niet-opgeslagen runtimewijzigingen vervangen door permanente configuratie. Voer reloads daarom alleen uit wanneer de wijzigingsset duidelijk is en er een beheerroute blijft bestaan.

---
id: linux-listening-socket-proces
title: Luisterende socket koppelen aan proces en configuratie
category: linux
subcategory: Netwerkdiagnose
description: Identificeert welk proces een lokale TCP- of UDP-poort opent en op welk adres het luistert.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, ss]
tags: [poorten, sockets, services]
status: general
source: Linux man-pages project ss | https://man7.org/linux/man-pages/man8/ss.8.html | general | 2026-12-01
---
## Luisteradres onderzoeken

Een dienst kan alleen op loopback luisteren terwijl een client een extern adres probeert, of onverwacht op alle interfaces bereikbaar zijn. Bekijk luisterende sockets en koppel ze aan processen.

```bash safe admin
sudo ss -lntup
```

Controleer protocol, lokaal adres, poort, proces en verwachte serviceconfiguratie. `127.0.0.1` of `::1` beperkt doorgaans tot lokaal verkeer; `0.0.0.0` of `::` kan op meerdere interfaces luisteren. Firewallregels bepalen daarnaast of verkeer wordt doorgelaten.

Stop niet zomaar een onbekend proces. Een poort kan door socket activation, een containerproxy of een clusteragent worden beheerd. Breng eigenaar en afhankelijkheden in kaart voordat je de dienst wijzigt.

---
id: linux-proc-luisteradres-bind
title: Dienst luistert alleen lokaal: bind-adres en firewall onderscheiden
category: linux
subcategory: Netwerkdiagnose
description: Bepaalt of een onbereikbare service door de bind-instelling of door filtering wordt veroorzaakt.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, sockets, firewall]
tags: [bind, loopback, troubleshooting]
status: general
source: Linux man-pages project ip-address | https://man7.org/linux/man-pages/man8/ip-address.8.html | general | 2026-12-01
---
## Luisterpunt vergelijken

Als een lokale test werkt maar een remote client niet, kijk eerst naar het bind-adres. Een service die uitsluitend op loopback luistert accepteert geen verbinding via een extern interface, zelfs als de firewall openstaat.

```bash safe
ss -lnt
ip address show
```

Vergelijk het lokale socketadres met de serverinterfaces en de naam waarmee clients verbinden. Controleer daarna pas hostfirewall, netwerkfirewall, NAT en routing. Verander het bind-adres niet naar alle interfaces zonder toegangsregels en dataclassificatie te controleren.

Na een configuratiewijziging test je lokaal en vanaf een geautoriseerde remote host. Controleer dat de poort niet onbedoeld op een beheer- of publiek netwerk verschijnt.

---
id: linux-ssh-known-host-fingerprint
title: SSH-hostkeywijziging veilig verifiëren
category: linux
subcategory: SSH-beheer
description: Voorkomt dat een hostkeymelding blind wordt verwijderd zonder de serveridentiteit te controleren.
kind: procedure
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, SSH, Linux]
tags: [hostkey, ssh, fingerprint]
status: general
source: OpenSSH ssh-keygen manual | https://man.openbsd.org/ssh-keygen | general | 2026-12-01
---
## Fingerprint verifiëren

Een veranderde SSH-hostkey kan een normale rebuild of IP-hergebruik betekenen, maar ook een verkeerde bestemming of onderschepping. Verwijder de oude entry niet voordat de nieuwe fingerprint via een vertrouwd kanaal is bevestigd.

Vraag de beheerder of configuratiebron om de fingerprint en vergelijk die met de clientmelding. Op de server kan de eigenaar de publieke hostkey fingerprint via de goedgekeurde beheerroute tonen. Controleer ook of DNS of een load balancer naar de juiste host wijst.

Pas na bevestiging kan de verouderde hostentry gericht worden verwijderd of bijgewerkt. Bewaar de verificatie en de reden voor de keyverandering in het ticket. Bij een onverwachte wijziging: stop de verbinding en behandel dit als security-incident.

---
id: linux-ssh-client-verbose-diagnose
title: OpenSSH-clientverbinding diagnosticeren met verbose logging
category: linux
subcategory: SSH-beheer
description: Onderscheidt DNS, netwerk, hostkey, authenticatie en serverbeleid bij SSH-problemen.
kind: troubleshooting
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, SSH, Linux]
tags: [ssh, verbose, diagnose]
status: general
source: OpenSSH ssh manual | https://man.openbsd.org/ssh | general | 2026-12-01
---
## Verbindingsstappen volgen

Gebruik een beperkte verbose sessie om te zien waar de verbinding stopt. Deel uitvoer zorgvuldig: hostnamen, gebruikersnamen, paden en aangeboden sleutelbestanden kunnen gevoelig zijn.

```bash safe
ssh -vvv -o ConnectTimeout=10 gebruiker@server.example
```

Zoek in de uitvoer naar de DNS-resolutie, TCP-connectie, hostkeycontrole en aangeboden authenticatiemethoden. Een netwerk-timeout is iets anders dan `Permission denied`; voor die laatste controleer je gebruiker, sleutelrechten, agent en serverbeleid.

Ga geen hostkeycontrole omzeilen en schakel geen zwakkere authenticatiemethode in als snelle fix. Als de serverconfiguratie moet worden aangepast, stem dat af met de beheerder en controleer logs aan de serverkant.

---
id: linux-sshd-config-validatie
title: OpenSSH-serverconfiguratie valideren vóór herladen
category: linux
subcategory: SSH-beheer
description: Controleert configuratiesyntaxis voordat een SSH-daemon wordt herladen en remote toegang risico loopt.
kind: procedure
platform: Linux en OpenSSH
difficulty: gevorderd
tech: [OpenSSH, Linux]
tags: [sshd, configuratie, remote-access]
status: general
source: OpenSSH sshd manual | https://man.openbsd.org/sshd | general | 2026-12-01
---
## Eerst valideren

Een fout in `sshd_config` kan nieuwe verbindingen blokkeren. Houd een bestaande beheerverbinding open en zorg voor console- of out-of-band-toegang voordat je wijzigingen maakt.

```bash safe admin
sudo sshd -t
sudo sshd -T
```

`sshd -t` controleert de configuratie op bekende fouten; `sshd -T` toont de effectieve configuratie. Beoordeel ook `Match`-blokken en eventuele include-bestanden voor de gebruiker en bron waarop je test.

Herlaad pas na succesvolle validatie en volgens de distributieprocedure. Test daarna een tweede nieuwe verbinding voordat je de oorspronkelijke sessie sluit. Bewaar een terugvalkopie met passende rechten en herstel die direct als de remote login faalt.

---
id: linux-ssh-agent-forwarding-risico
title: SSH-agent forwarding alleen gericht inschakelen
category: linux
subcategory: SSH-beveiliging
description: Beschrijft het risico dat een doorgestuurde agent door een remote host kan worden misbruikt.
kind: concept
platform: Linux en OpenSSH
difficulty: gevorderd
tech: [OpenSSH, SSH-agent]
tags: [agent-forwarding, ssh, secrets]
status: general
source: OpenSSH ssh_config manual ForwardAgent | https://man.openbsd.org/ssh_config | general | 2026-12-01
---
## Beperk de vertrouwensketen

Agent forwarding maakt het mogelijk om via een tussenhost authenticatie te gebruiken zonder privésleutels daarheen te kopiëren. Een beheerder van die remote host kan echter mogelijk de doorgestuurde agent gebruiken zolang de sessie actief is.

Schakel forwarding daarom alleen in voor een concreet, goedgekeurd pad naar een vertrouwde vervolghost. Gebruik een `Host`-specifieke instelling in de clientconfiguratie in plaats van globaal `ForwardAgent yes`. Overweeg een tijdelijke agent en beperkte sleutelduur.

```ssh safe
Host jump.example
    ForwardAgent no
```

Controleer het effectieve clientbeleid met `ssh -G host`. Een sleutelbestand kopiëren naar tussenhosts is geen veiliger alternatief; gebruik daarvoor een goedgekeurde sleutelbeheeroplossing.

---
id: linux-sftp-chroot-checklist
title: SFTP-chroot vereisten controleren vóór ingebruikname
category: linux
subcategory: SSH-beheer
description: Controleert directory-eigenaarschap en schrijfgrenzen voor een beperkte SFTP-gebruiker.
kind: reference
platform: Linux en OpenSSH
difficulty: gevorderd
tech: [OpenSSH, SFTP, Linux]
tags: [sftp, chroot, ssh]
status: general
source: OpenSSH sshd_config manual ChrootDirectory | https://man.openbsd.org/sshd_config | general | 2026-12-01
---
## Directorygrens ontwerpen

Een `ChrootDirectory` moet aan strikte eigenaarschap- en schrijfrechten voldoen. Vaak is de chroot-root eigendom van root en niet schrijfbaar door de gebruiker; een aparte subdirectory geeft de gebruiker de benodigde uploadrechten.

Controleer de volledige padketen, ACL's, groepstoegang en de effectieve `Match`-regel. Een foutieve owner of writable parent kan ertoe leiden dat `sshd` de login weigert. Test met een aparte testaccount en bevestig dat die buiten de bedoelde SFTP-map geen zicht heeft.

```bash safe admin
namei -l /srv/sftp/gebruiker/upload
```

Verifieer de exacte OpenSSH-vereisten van de doelversie. Wijzig geen productiehome-directory naar root-eigendom zonder impactanalyse; de gebruiker kan daardoor bestanden niet meer kunnen aanpassen.

---
id: linux-tls-certificaat-datum-klok
title: TLS-fouten door een onjuiste systeemtijd uitsluiten
category: linux
subcategory: TLS-diagnose
description: Controleert of lokale tijd en synchronisatie certificaatvalidatie beïnvloeden.
kind: troubleshooting
platform: Linux
difficulty: beginner
tech: [Linux, TLS, timedatectl]
tags: [clock, certificates, tls]
status: general
source: systemd timedatectl manual | https://www.freedesktop.org/software/systemd/man/latest/timedatectl.html | general | 2026-12-01
---
## Tijd en synchronisatie

Een certificaat kan geldig zijn voor de server maar als verlopen of nog niet geldig worden gezien wanneer de clientklok sterk afwijkt. Controleer de UTC-tijd, tijdzone en synchronisatiestatus.

```bash safe
date -u
timedatectl status
```

Vergelijk de systeemklok met een betrouwbare referentie en controleer welke time-service de host gebruikt. Een afwijking kan ook invloed hebben op logs, tokens en directory-authenticatie.

Pas de klok niet handmatig aan als een beheerde time-service beschikbaar is. Herstel de NTP-configuratie en verifieer daarna synchronisatie. Bij systemen met strikte tijdseisen stem je correcties af, omdat een grote tijdsprong applicaties of databases kan beïnvloeden.

---
id: linux-mount-fstab-validatie-voor-reboot
title: Fstab-wijziging veilig controleren vóór een reboot
category: linux
subcategory: Opslagbeheer
description: Controleert syntax en bereikbaarheid van mountdefinities voordat de volgende boot ervan afhankelijk wordt.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, fstab, mount]
tags: [fstab, mount, boot]
status: general
source: Linux man-pages project fstab | https://man7.org/linux/man-pages/man5/fstab.5.html | general | 2026-12-01
---
## Configuratie testen

Een fout in `/etc/fstab` kan een boot vertragen of in emergency mode brengen. Maak een goedgekeurde back-up en controleer de velden: device of UUID, mountpunt, type, opties, dump en fsck-volgorde.

```bash safe admin
sudo findmnt --verify --verbose
sudo mount -a
```

`mount -a` kan mounts daadwerkelijk activeren. Gebruik het alleen in een passend venster en controleer vooraf dat remote of externe volumes bereikbaar zijn. Laat kritieke netwerkvolumes niet onbedoeld een boot blokkeren; kies alleen na analyse passende automount- of timeoutopties.

Na de test controleer je `findmnt` en de logs. Plan een reboot alleen als consoletoegang en herstelstappen klaarstaan. Verwijder de tijdelijke back-up pas wanneer de nieuwe configuratie is bevestigd.

---
id: linux-cifs-credentials-file
title: CIFS-mountcredentials buiten de fstab beschermen
category: linux
subcategory: Opslagbeheer
description: Voorkomt dat een SMB-wachtwoord zichtbaar wordt in shellgeschiedenis of procesargumenten.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, CIFS, SMB]
tags: [cifs, credentials, fstab]
status: general
source: Linux kernel CIFS documentation | https://docs.kernel.org/filesystems/cifs/usage.html | general | 2026-12-01
---
## Credentials beperken

Zet een SMB-wachtwoord niet rechtstreeks in een shellcommando of gedeelde configuratie. Gebruik waar de lokale mountmethode dit ondersteunt een apart credentials-bestand met strikt beperkte eigenaarschap- en leesrechten.

```bash safe admin
sudo install -o root -g root -m 600 /dev/null /root/.smb-credentials
```

Vul gebruikersnaam, domein en secret via de goedgekeurde secretprocedure in en verwijs vanuit de mountconfiguratie naar dat bestand. Controleer dat het pad niet in een ticket, shell history of world-readable back-up terechtkomt.

Rotatie moet ook de gemounte sessie en eventuele automounts meenemen. Gebruik waar beschikbaar een beheerde secret store of Kerberos in plaats van langdurig gedeelde wachtwoorden. Test de mount met least privilege en controleer de server-side ACL's.

---
id: linux-systemd-inhibit-maintenance
title: Onbedoelde slaapstand tijdens beheerde onderhoudstaken voorkomen
category: linux
subcategory: Beheerprocessen
description: Toont welke inhibitors systeem-suspend blokkeren tijdens updates of beheerwerk.
kind: command
platform: Linux met systemd
difficulty: beginner
tech: [systemd, Linux]
tags: [maintenance, suspend, inhibitors]
status: general
source: systemd-inhibit manual | https://www.freedesktop.org/software/systemd/man/latest/systemd-inhibit.html | general | 2026-12-01
---
## Inhibitors uitlezen

Op systemen die kunnen suspenden kan een desktopcomponent of beheerproces slaapstand tijdelijk blokkeren. Bekijk de actieve inhibitors bij een onderhoudstaak die onverwacht wordt onderbroken of waarbij suspend juist niet optreedt.

```bash safe
systemd-inhibit --list
```

Beoordeel welk proces de inhibitor houdt en waarom. Beëindig het proces niet alleen om de inhibitor te verwijderen; dat kan een update, back-up of sessie beschadigen.

Een expliciete `systemd-inhibit`-wrapper kan voor een korte goedgekeurde taak geschikt zijn, maar houd de scope en duur beperkt. Serverbeleid en hardwarebeheer kunnen suspend apart regelen. Controleer na afloop dat de taak en de gewenste energie-instellingen zijn hersteld.

---
id: linux-ntp-source-control
title: Tijdbron en NTP-synchronisatie op Linux vaststellen
category: linux
subcategory: Tijdbeheer
description: Identificeert actieve tijdsynchronisatie en helpt afwijkingen tussen host en directory te verklaren.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, NTP, chrony, systemd-timesyncd]
tags: [ntp, clock, time]
status: general
source: systemd timedatectl manual | https://www.freedesktop.org/software/systemd/man/latest/timedatectl.html | general | 2026-12-01
---
## Synchronisatie vaststellen

Controleer eerst of de host een synchronisatiebron gebruikt en welke service die beheert. Meerdere gelijktijdige tijdclients kunnen elkaar tegenwerken.

```bash safe
timedatectl status
systemctl --type=service --state=running | grep -E 'chrony|timesyncd|ntp'
```

Gebruik daarna de diagnostiek van de actieve implementatie, bijvoorbeeld `chronyc sources` voor chrony. Controleer bereikbaarheid naar de bron, firewall en eventuele virtuele host-time-sync instellingen.

Een gesynchroniseerde status is geen garantie dat de gekozen bron de juiste organisatiebron is. Vergelijk beleid, offset en bronidentiteit. Verander geen NTP-serverinstellingen zonder goedkeuring; foutieve tijd werkt door in certificaten, logs, Kerberos en geplande taken.

---
id: linux-ipv6-listener-diagnose
title: IPv6-listeners meenemen in een Linux-poortcontrole
category: linux
subcategory: Netwerkdiagnose
description: Voorkomt dat een dienst alleen via IPv6 openstaat terwijl de controle uitsluitend IPv4 bekijkt.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, IPv6, ss]
tags: [ipv6, listener, security]
status: general
source: Linux man-pages project ss | https://man7.org/linux/man-pages/man8/ss.8.html | general | 2026-12-01
---
## Beide address families bekijken

Een socket kan op IPv4, IPv6 of een wildcardadres luisteren. Een IPv4-only controle mist dan mogelijk een bereikbare IPv6-listener.

```bash safe admin
sudo ss -lntup
ip -6 address show
```

Controleer het lokale adres en de socketopties, en test vanaf een toegestane IPv6-client als IPv6 in scope is. De interactie tussen een IPv6 wildcard-socket en IPv4-mapped verbindingen hangt af van systeem- en applicatie-instellingen.

Firewallbeleid moet voor beide families worden bekeken. Schakel IPv6 niet globaal uit als workaround; dat kan onverwachte netwerkfuncties breken en laat de echte applicatie- of firewallconfiguratie onopgelost.

---
id: linux-shellcheck-scriptcontrole
title: Shellscripts statisch controleren met ShellCheck
category: linux
subcategory: Scripting
description: Vindt veelvoorkomende quoting-, variabele- en portabilityproblemen vóór een script wordt uitgerold.
kind: command
platform: Linux
difficulty: beginner
tech: [Bash, ShellCheck]
tags: [shellscript, linting, kwaliteit]
status: general
source: ShellCheck documentation | https://www.shellcheck.net/wiki/ | general | 2026-12-01
---
## Statische controle

ShellCheck signaleert veelvoorkomende fouten in shellscripts, zoals onveilige woord-splitting, niet-gequote variabelen en verdachte constructies. Het is een statische controle en voert het script niet uit.

```bash safe
shellcheck script.sh
```

Beoordeel iedere melding in de context van de bedoelde shell en minimale ondersteunde versie. Een suppressie hoort een korte reden te hebben; onderdruk niet alle waarschuwingen omdat één regel bewust afwijkend is.

Voer scripts daarnaast uit in een testomgeving met representatieve invoer en foutpaden. Controleer expliciet lege strings, spaties in paden, ontbrekende bestanden en niet-nul exitcodes. Laat een lintresultaat niet gelden als goedkeuring voor destructieve acties.

---
id: linux-bash-pipefail-errexit
title: Pipelinefouten in Bash zichtbaar maken met pipefail
category: linux
subcategory: Scripting
description: Voorkomt dat een pipeline alleen de succesvolle exitcode van de laatste opdracht teruggeeft.
kind: concept
platform: Linux en Bash
difficulty: gemiddeld
tech: [Bash, Linux]
tags: [pipelines, exitcode, scripts]
status: general
source: GNU Bash manual pipelines | https://www.gnu.org/software/bash/manual/html_node/Pipelines.html | general | 2026-12-01
---
## Exitstatus begrijpen

Standaard is de status van een Bash-pipeline doorgaans de status van de laatste opdracht. Als een eerdere stap faalt maar de laatste `grep`, `sort` of `tee` slaagt, kan een script ten onrechte succes melden.

```bash safe
set -o pipefail
producer | transformer | consumer
status=$?
printf 'pipeline status: %s\n' "$status"
```

`pipefail` laat een fout in de pipeline doorwerken. Het combineert niet automatisch alle foutafhandeling en kan bestaande scripts anders laten stoppen. Test daarom de bedoelde foutpaden en begrijp hoe `errexit`, subshells en conditionele lijsten interageren.

Voor kritieke scripts controleer je expliciet de status en leg je herstelgedrag vast. Blind `set -e` toevoegen kan ook legitieme conditionele opdrachten beëindigen.

---
id: linux-bash-readarray-invoer
title: Regels veilig verwerken met Bash readarray
category: linux
subcategory: Scripting
description: Vermindert problemen met spaties en globbing bij het lezen van regelgebaseerde tekstbestanden.
kind: command
platform: Linux en Bash
difficulty: gemiddeld
tech: [Bash, Linux]
tags: [readarray, scripting, input]
status: general
source: GNU Bash manual arrays | https://www.gnu.org/software/bash/manual/html_node/Arrays.html | general | 2026-12-01
---
## Regelgrenzen behouden

Gebruik een array wanneer een Bash-script regels uit een bestand als afzonderlijke elementen nodig heeft. Een gewone `for x in $(cat bestand)` splitst op whitespace en voert globbing uit, waardoor paden met spaties onverwacht veranderen.

```bash safe
mapfile -t regels < lijst.txt
for regel in "${regels[@]}"; do
    printf '%s\n' "$regel"
done
```

`mapfile` leest de hele invoer in het geheugen. Voor grote bestanden is een regel-voor-regel loop geschikter. Lege regels en een laatste regel zonder newline moeten expliciet worden meegenomen als dat voor de toepassing belangrijk is.

Behandel invoer nog steeds als data: controleer paden voordat je ze doorgeeft aan commando's die wijzigen of verwijderen. Quoting voorkomt woord-splitting maar valideert geen onbetrouwbare waarden.

---
id: linux-shell-quoting-command-substitution
title: Bash-quoting en command substitution veilig toepassen
category: linux
subcategory: Scripting
description: Legt uit hoe quoting woord-splitting beperkt en hoe opdrachtuitvoer gecontroleerd wordt opgeslagen.
kind: concept
platform: Linux en Bash
difficulty: gemiddeld
tech: [Bash, Linux]
tags: [quoting, command-substitution, scripting]
status: general
source: GNU Bash manual shell expansions | https://www.gnu.org/software/bash/manual/html_node/Shell-Expansions.html | general | 2026-12-01
---
## Variabelen als data behandelen

Dubbele quotes rond een variabele voorkomen dat de shell de waarde opsplitst op spaties of wildcardtekens uitbreidt. Dit voorkomt veel fouten met bestandsnamen, maar beschermt niet tegen elke onveilige invoer of verkeerd gekozen opdracht.

```bash safe
bestand='rapport met spaties.txt'
printf '%s\n' "$bestand"
```

Command substitution met `$(...)` voert een opdracht uit en vervangt die door de uitvoer. Controleer dat de opdracht veilig is en behandel de output passend; shell-variabelen verwijderen doorgaans afsluitende newline-tekens.

Gebruik arrays voor lijsten van argumenten en vermijd `eval` voor dynamische strings. Test invoer met spaties, lege waarden en shellmetatekens. Bij destructieve opdrachten maak je de uiteindelijke doelset zichtbaar voordat je die uitvoert.

---
id: linux-systemd-service-omgeving-tonen
title: Effectieve systemd-serviceomgeving onderzoeken
category: linux
subcategory: Systemd
description: Vergelijkt Environment-, EnvironmentFile- en managerinstellingen bij ontbrekende variabelen.
kind: troubleshooting
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, Linux]
tags: [environment, systemd, services]
status: general
source: systemd.exec manual | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | general | 2026-12-01
---
## Herkomst controleren

Een service erft niet automatisch de interactieve omgeving van een beheerder. Variabelen kunnen afkomstig zijn uit unit directives, een `EnvironmentFile`, managerinstellingen of de applicatie zelf.

```bash safe admin
systemctl show voorbeeld.service --property=Environment,EnvironmentFiles
systemctl cat voorbeeld.service
```

Deze weergave kan gevoelige waarden tonen. Deel uitvoer niet ongefilterd als er tokens, wachtwoorden of interne endpoints in kunnen staan. Gebruik voor secrets bij voorkeur het goedgekeurde secretmechanisme van het platform in plaats van plaintext environment values.

Controleer spelling, bestandsrechten en de exacte runtime-service. Wijzig een drop-in pas nadat de verwachte waarde en eigenaar zijn bevestigd; laad daarna systemd opnieuw en herstart de service in een change window.

---
id: linux-process-memory-maps-smaps
title: Geheugengebruik van een proces verder onderzoeken met smaps_rollup
category: linux
subcategory: Prestatieanalyse
description: Geeft een kernoverzicht van resident en proportioneel geheugen voor een specifieke PID.
kind: command
platform: Linux
difficulty: gevorderd
tech: [Linux, procfs, memory]
tags: [memory, procfs, process]
status: general
source: Linux kernel proc documentation | https://docs.kernel.org/filesystems/proc.html | general | 2026-12-01
---
## Procesgeheugen lezen

`RSS` telt resident pagina's, maar gedeelde libraries kunnen daardoor dubbel worden geteld wanneer je processen optelt. `smaps_rollup` biedt per proces een samenvatting, inclusief proportionele waarden die gedeeld geheugen verdelen.

```bash safe
cat /proc/1234/smaps_rollup
```

Vervang PID door het proces uit de incidentregistratie. Toegang kan worden beperkt door procfs- of containerbeleid. De meting is een momentopname; vergelijk meerdere tijdstippen en kijk naar cgroup-limieten wanneer de applicatie in een container draait.

Een hoge waarde bewijst geen memory leak. Controleer workload, cache, shared mappings en OOM-events. Stop of herstart het proces pas met goedkeuring van de service-eigenaar.

---
id: linux-zombie-processen-onderzoek
title: Zombieprocessen herkennen en de ouder onderzoeken
category: linux
subcategory: Procesdiagnose
description: Onderscheidt een zombieproces van een actief proces en identificeert de verantwoordelijke parent.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, ps]
tags: [zombie, processes, diagnose]
status: general
source: Linux man-pages project proc | https://man7.org/linux/man-pages/man5/proc.5.html | general | 2026-12-01
---
## Status en parent

Een zombie heeft zijn uitvoering beëindigd maar is nog niet door het ouderproces opgeruimd. Het verbruikt geen normale CPU-tijd of werkgeheugen, maar blijft een procesentry totdat de parent de exitstatus ophaalt.

```bash safe
ps -eo pid,ppid,stat,comm | awk '$3 ~ /Z/ {print}'
```

Bekijk de PPID en de status van de ouder. Het beëindigen van de zombie zelf heeft geen effect; herstel ligt doorgaans bij het parent-proces of de applicatie die child-processen niet correct afhandelt. Een enkele zombie is niet altijd urgent, maar een groeiende reeks kan op een fout wijzen.

Herstart de parent alleen na impactanalyse, want dat kan actieve taken beëindigen. Verzamel aantallen, tijdsverloop en logs voor de applicatie-eigenaar.

---
id: linux-cron-omgeving-pad-diagnose
title: Cron-taak faalt door een afwijkende omgeving onderzoeken
category: linux
subcategory: Taakplanning
description: Controleert PATH, werkdirectory, shell en uitvoer wanneer een opdracht alleen interactief werkt.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [cron, Bash, Linux]
tags: [cron, environment, path]
status: general
source: crontab manual | https://man7.org/linux/man-pages/man5/crontab.5.html | general | 2026-12-01
---
## Context reconstrueren

Een cron-taak krijgt meestal een minimale omgeving en draait niet automatisch vanuit de interactieve werkdirectory van een gebruiker. Een opdracht met relatief pad of een binary die alleen via een shellprofiel in `PATH` staat kan daardoor falen.

Controleer de crontab, gebruiker, shell, absolute paden en geplande uitvoerredirectie. Laat het script zijn werkdirectory expliciet instellen en log begin, einde en exitstatus naar de goedgekeurde loglocatie.

Voer een test uit als dezelfde gebruiker met een vergelijkbare minimale omgeving. Vermijd het loggen van secrets of volledige omgevingsvariabelen. Controleer ook rechten op script, invoerbestanden en outputmap; een handmatige run als root bewijst niet dat de geplande taak kan slagen.

---
id: linux-ssh-connectionmultiplexing
title: SSH-connectionmultiplexing beoordelen bij vastlopende sessies
category: linux
subcategory: SSH-beheer
description: Verklaart gedeelde SSH-verbindingen en helpt ControlMaster-sessies gericht te controleren.
kind: reference
platform: Linux en OpenSSH
difficulty: gevorderd
tech: [OpenSSH, SSH]
tags: [controlmaster, multiplexing, ssh]
status: general
source: OpenSSH ssh_config manual ControlMaster | https://man.openbsd.org/ssh_config | general | 2026-12-01
---
## Gedeelde verbinding

OpenSSH kan meerdere sessies via één masterverbinding laten lopen. Dit versnelt herhaalde verbindingen, maar een oude of vastgelopen master kan nieuwe sessies beïnvloeden en de socket moet privé blijven.

Bekijk de effectieve instellingen met `ssh -G host` en controleer de `ControlMaster`, `ControlPath` en `ControlPersist`-waarden. Gebruik een pad dat per gebruiker en host uniek is en niet schrijfbaar voor andere accounts.

Sluit een master alleen gecontroleerd af als je zeker weet welke sessies ervan afhankelijk zijn. `ssh -O check host` kan helpen de master te controleren; de exacte werking hangt af van clientconfiguratie en versie. Schakel multiplexing niet globaal uit voordat de oorzaak is vastgesteld.

---
id: linux-ssh-proxyjump-keten-diagnose
title: SSH ProxyJump-keten per hop diagnosticeren
category: linux
subcategory: SSH-beheer
description: Scheidt problemen met de jumphost van DNS, route of authenticatie op de eindhost.
kind: troubleshooting
platform: Linux en OpenSSH
difficulty: gevorderd
tech: [OpenSSH, SSH]
tags: [proxyjump, bastion, troubleshooting]
status: general
source: OpenSSH ssh_config manual ProxyJump | https://man.openbsd.org/ssh_config | general | 2026-12-01
---
## Hop voor hop

Een ProxyJump-verbinding bevat meerdere netwerk- en authenticatiestappen. Controleer eerst of de client de jumphost bereikt en daarna of de jumphost de eindhost kan bereiken volgens beleid.

```bash safe
ssh -vvv -J beheer@jump.example gebruiker@doel.example
```

Gebruik alleen goedgekeurde hostnamen en accounts. De verbose uitvoer kan interne topologie onthullen. Kijk waar de handshake stopt; een fout op de eerste hop is iets anders dan een DNS- of firewallprobleem vanaf de jumphost.

Beveilig de jump host als afzonderlijke vertrouwensgrens. Sla geen privésleutel op de tussenhost op en omzeil hostkeyvalidatie niet. Stem logging en toegang af op het bastionbeleid.

---
id: linux-docker-daemon-socket-rechten
title: Toegang tot de Docker-socket als beheerprivilege beoordelen
category: linux
subcategory: Containerbeheer
description: Legt uit waarom lidmaatschap van de Docker-groep doorgaans gelijkstaat aan vergaande hostcontrole.
kind: concept
platform: Linux met Docker Engine
difficulty: gevorderd
tech: [Docker, Linux, security]
tags: [docker-socket, permissions, privilege]
status: general
source: Docker Engine security documentation | https://docs.docker.com/engine/security/ | general | 2026-12-01
---
## Sockettoegang beperken

De Docker daemon biedt krachtige hostacties. Een gebruiker die de daemon onbeperkt kan aanroepen, kan vaak containers starten die hostpaden mounten en zo vergaande controle verkrijgen. Behandel toegang tot `/var/run/docker.sock` daarom als een beheerdersprivilege.

Inventariseer groepslidmaatschap, socketrechten, daemoncontext en eventuele rootless configuratie. Geef toegang alleen op basis van rol en goedkeuring; gebruik voor beperkte workflows een gecontroleerde build- of orchestratie-interface.

Rootless Docker vermindert bepaalde hostrisico's, maar vervangt geen containerisolatie, patchbeheer of secretbeleid. Controleer de gekozen architectuur en beperk mounts, capabilities en netwerktoegang volgens de workloadbehoefte.

---
id: linux-container-cgroup-oom-events
title: Containergeheugenlimiet en OOM-events koppelen aan cgroup
category: linux
subcategory: Containerdiagnose
description: Onderscheidt hostgeheugendruk van een limiet die alleen de container raakt.
kind: troubleshooting
platform: Linux met cgroup v2
difficulty: gevorderd
tech: [Linux, cgroups, containers]
tags: [oom, memory, containers]
status: general
source: Linux kernel cgroup v2 documentation | https://docs.kernel.org/admin-guide/cgroup-v2.html | general | 2026-12-01
---
## Limiet en event controleren

Een container kan door een cgroup-limiet worden beëindigd terwijl de host nog geheugen beschikbaar heeft. Controleer containerstatus, ingestelde limiet, gebruik en OOM-events in de bijbehorende cgroup.

```bash safe
cat /sys/fs/cgroup/memory.max
cat /sys/fs/cgroup/memory.current
cat /sys/fs/cgroup/memory.events
```

Deze paden gelden voor cgroup v2 en de zichtbare cgroup van het proces. Orchestrators of namespaces kunnen een ander pad presenteren; volg de runtime- of platformdocumentatie.

Verhoog de limiet niet zonder workloadmeting en node-capaciteit te controleren. Een grotere limiet kan node-instabiliteit veroorzaken. Vergelijk piekgeheugen, requests/limits en applicatiegedrag; onderzoek ook eventuele geheugengroei of cache.

---
id: linux-filesystem-readonly-diagnose
title: Read-only aangekoppeld filesystem onderzoeken
category: linux
subcategory: Opslagdiagnose
description: Verzamelt mount- en kernelmeldingen wanneer een bestandssysteem onverwacht alleen-lezen wordt.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, filesystems, dmesg]
tags: [read-only, filesystem, storage]
status: general
source: Linux kernel filesystem documentation | https://docs.kernel.org/filesystems/ | general | 2026-12-01
---
## Eerst gegevens behouden

Een filesystem kan read-only worden gezet na I/O-fouten, apparaatproblemen of een expliciete mountoptie. Probeer niet meteen remount naar read-write: dat kan schade verergeren of meldingen verbergen.

```bash safe admin
findmnt -no SOURCE,FSTYPE,OPTIONS /pad
dmesg --ctime | tail -n 100
journalctl -k -b --no-pager
```

Controleer opslagpad, RAID/SAN-status, kernelmeldingen en recente changes. Leg device-id, mountopties en fouttijd vast. Maak waar mogelijk een veilige kopie van kritieke data voordat herstelacties starten.

Filesystemcontrole of remount vereist een passend maintenance window en vaak een unmount. Volg de filesystem- en opslagleveranciersprocedure. Bij herhaalde I/O-fouten eerst onderliggende hardware of storage herstellen.

---
id: linux-mount-namespace-process
title: Mountnamespace van een proces vergelijken met de host
category: linux
subcategory: Containerdiagnose
description: Verklaart waarom een service andere mounts ziet dan een interactieve beheersessie.
kind: reference
platform: Linux
difficulty: gevorderd
tech: [Linux, namespaces, procfs]
tags: [mount-namespace, containers, mounts]
status: general
source: Linux man-pages project namespaces | https://man7.org/linux/man-pages/man7/namespaces.7.html | general | 2026-12-01
---
## Mountzicht vergelijken

Containers en geïsoleerde services kunnen een eigen mountnamespace hebben. Daardoor kan een bestand op de host bestaan maar voor het proces ontbreken, of andersom.

```bash safe admin
findmnt
sudo nsenter -t 1234 -m findmnt
```

Vervang de PID door de relevante proces-ID en gebruik `nsenter` alleen met goedkeuring. Vergelijk de mounts, bind mounts en read-only flags vanuit beide contexten. Een PID in een container kan op de host een andere identificatie hebben.

Verander geen namespace mounts tijdens incidentdiagnose zonder impactanalyse. Controleer ook de container runtime- of systemd-unitconfiguratie die de namespace heeft aangemaakt. Documenteer welke context bij iedere commandoutput hoort.

---
id: linux-fstrim-ssd-planning
title: Discard en fstrim voor SSD-opslag beoordelen
category: linux
subcategory: Opslagbeheer
description: Controleert of periodieke TRIM geschikt is voor het onderliggende opslagpad.
kind: concept
platform: Linux
difficulty: gemiddeld
tech: [Linux, fstrim, SSD]
tags: [trim, ssd, storage]
status: general
source: Linux man-pages project fstrim | https://man7.org/linux/man-pages/man8/fstrim.8.html | general | 2026-12-01
---
## Opslagpad en beleid

TRIM/discard meldt ongebruikte blokken aan opslag die deze functionaliteit ondersteunt. Dit kan helpen bij SSD's en thin-provisioned storage, maar de juiste aanpak hangt af van hypervisor, array, filesystem en beveiligingsbeleid.

Controleer of de blocklaag discard ondersteunt en welk periodiek beheer al actief is. `fstrim --dry-run` kan beschikbare informatie tonen op systemen die de optie ondersteunen; volg de lokale man-page en distributie-instructies.

Voer geen handmatige trim uit op een onbekende of gedeelde storageconfiguratie. Sommige omgevingen willen discard om performance- of privacyredenen beperken. Verifieer na wijziging de timerstatus en monitor storagegedrag.

---
id: linux-readonly-bind-mount-config
title: Read-only bind mount toepassen voor een beperkte service
category: linux
subcategory: Beveiliging
description: Beperkt een proces tot leesbare toegang op een gemounte directory waar schrijfwerk niet nodig is.
kind: concept
platform: Linux
difficulty: gevorderd
tech: [Linux, mount, systemd]
tags: [bind-mount, least-privilege, filesystem]
status: general
source: Linux man-pages project mount | https://man7.org/linux/man-pages/man8/mount.8.html | general | 2026-12-01
---
## Schrijfvlak verkleinen

Een read-only bind mount kan voorkomen dat een service een bestaand pad wijzigt wanneer die alleen leesrechten nodig heeft. Dit is aanvullend op Unix-rechten en applicatiebeveiliging, geen vervanging ervan.

Bepaal eerst of de service tijdelijke bestanden, sockets of updates in het pad nodig heeft. Test de wijziging buiten productie en controleer dat uitsluitend de bedoelde mount read-only wordt gemaakt. Mountopties en mogelijkheden verschillen per kernel en beheerlaag.

Systemd kan voor een service specifieke filesystembeperkingen toepassen; containers gebruiken doorgaans runtimeconfiguratie. Kies één beheerpunt, documenteer de wijziging en controleer na restart dat de effectieve mountoptie actief is.

---
id: linux-logbestand-permissies-umask
title: Logbestandrechten en toegangspaden controleren
category: linux
subcategory: Logging
description: Vindt te ruime logrechten of ontbrekende groepsrechten zonder logs zelf te wijzigen.
kind: troubleshooting
platform: Linux
difficulty: beginner
tech: [Linux, stat, permissions]
tags: [logs, permissions, privacy]
status: general
source: Linux man-pages project stat | https://man7.org/linux/man-pages/man1/stat.1.html | general | 2026-12-01
---
## Rechten in context

Controleer bestand én directorypad: een veilig bestand is nog toegankelijk als de bovenliggende map te ruim leesbaar is, en een log kan voor de dienst onschrijfbaar zijn door een verkeerde groep.

```bash safe admin
namei -l /var/log/voorbeeld/app.log
stat -c '%U:%G %a %n' /var/log/voorbeeld/app.log
```

Vergelijk de eigenaar, groep en modus met de documentatie van de dienst. Logbestanden bevatten soms persoonsgegevens, sessiegegevens of tokens en horen niet standaard wereldleesbaar te zijn.

Wijzig niet blind de rechten van een hele logmap: applicaties en logrotate kunnen verschillende verwachtingen hebben. Corrigeer gericht, herlaad de dienst indien nodig en controleer of nieuwe bestanden de juiste eigenaar en modus krijgen.

---
id: linux-rotatie-logrotate-debug
title: Logrotate-status en mislukte rotaties onderzoeken
category: linux
subcategory: Logging
description: Controleert configuratie, state en dry-run-uitvoer wanneer logbestanden niet roteren.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, logrotate]
tags: [logrotate, logs, disk]
status: general
source: logrotate manual | https://man7.org/linux/man-pages/man8/logrotate.8.html | general | 2026-12-01
---
## Configuratie en status

Een niet-roterend log kan diskruimte vullen. Bekijk de hoofdconfiguratie, include-bestanden, eigenaarschap en eventuele applicatie-heropenactie. Gebruik de debugmodus om de geplande beslissingen te zien zonder rotatie uit te voeren.

```bash safe admin
sudo logrotate --debug /etc/logrotate.conf
sudo logrotate --verbose /etc/logrotate.conf
```

De verbose uitvoering kan wel wijzigingen uitvoeren; gebruik die alleen in een passend venster. Vergelijk de statefile en de laatste run van de timer of cron-taak. Een glob die geen bestand matcht kan ook een configuratieprobleem maskeren.

Pas compressie, `copytruncate` of scripts niet blind toe. De juiste methode hangt af van hoe de applicatie logs opent. Test de rotatie met de service-eigenaar en bewaak daarna loggroei en diskgebruik.

---
id: linux-users-groups-getent-conflict
title: UID- en GID-conflicten tussen lokale en centrale accounts onderzoeken
category: linux
subcategory: Identiteit
description: Spoort dubbele numerieke identiteiten op die eigenaarschap en toegangscontrole verwarrend maken.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, NSS, UID, GID]
tags: [uid, gid, identity]
status: general
source: Linux man-pages project passwd | https://man7.org/linux/man-pages/man5/passwd.5.html | general | 2026-12-01
---
## Numerieke identiteit vergelijken

Linux-bestandseigenaarschap wordt numeriek opgeslagen. Als twee accounts dezelfde UID of GID gebruiken, kan een bestand met een naam worden getoond die niet overeenkomt met de identiteit die het oorspronkelijk heeft aangemaakt.

```bash safe
getent passwd gebruikersnaam
getent group groepsnaam
ls -ln /pad/naar/bestand
```

Vergelijk NSS-resultaten, directorybeheer en lokale `/etc/passwd`/`/etc/group`-entries. Verander UID's niet zonder inventarisatie van lokale bestanden, NFS-data, containers en back-ups; een wijziging kan toegang voor veel workloads veranderen.

Laat identiteitsconflicten oplossen door de accountbeheerder en plan eigenaarschapcorrecties apart. Leg oude en nieuwe numerieke IDs vast en test op een niet-kritieke dataset.

---
id: linux-sudo-omgeving-secure-path
title: sudo-omgevingsverschillen bij beheerscripts diagnosticeren
category: linux
subcategory: Privilegebeheer
description: Verklaart waarom PATH en variabelen veranderen wanneer een opdracht via sudo draait.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [sudo, Linux]
tags: [sudo, environment, path]
status: general
source: sudoers manual | https://man7.org/linux/man-pages/man5/sudoers.5.html | general | 2026-12-01
---
## Effectieve context bekijken

`sudo` kan omgevingsvariabelen opschonen of vervangen door een beveiligde PATH. Een script dat interactief werkt, kan daardoor onder verhoogde rechten een andere executable of config vinden.

```bash safe
command -v tool
sudo -l
sudo sh -c 'printf "%s\n" "$PATH"'
```

Gebruik absolute paden voor beheercommando's en controleer welk bestand wordt aangeroepen. Voeg niet globaal `SETENV` of een ruime `env_keep`-regel toe; daarmee kan een gebruiker de omgeving van een geprivilegieerd proces beïnvloeden.

Wijzig sudoers alleen via de goedgekeurde methode en valideer de syntax voordat je de sessie sluit. Sla geen geheime variabelen in shellgeschiedenis of ticketuitvoer op.

---
id: linux-ssh-authorized-keys-rechten
title: OpenSSH authorized_keys-rechten en eigenaarschap controleren
category: linux
subcategory: SSH-beheer
description: Helpt publieke-sleutelauthenticatie herstellen wanneer SSH door te ruime rechten weigert.
kind: troubleshooting
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, SSH, Linux]
tags: [authorized-keys, permissions, ssh]
status: general
source: OpenSSH sshd manual StrictModes | https://man.openbsd.org/sshd_config | general | 2026-12-01
---
## Pad en permissies controleren

OpenSSH kan sleutelbestanden negeren als home-directory, `.ssh` of `authorized_keys` niet aan de serververeisten voldoen. Controleer elke directory in het pad, niet alleen het bestand.

```bash safe admin
namei -l /home/gebruiker/.ssh/authorized_keys
stat -c '%U:%G %a %n' /home/gebruiker /home/gebruiker/.ssh /home/gebruiker/.ssh/authorized_keys
```

Vergelijk de eigenaar met de bedoelde account en bekijk `StrictModes` en eventuele `Match`-regels. Logs van de SSH-service geven vaak extra aanwijzingen. Deel publieke sleutels niet als geheim, maar behandel logs en accountnamen wel volgens intern beleid.

Wijzig rechten gericht volgens de lokale OpenSSH-configuratie. Herstart niet onnodig; een bestaande sessie kan nodig zijn om herstel te doen. Test een nieuwe login voordat je de huidige verbinding sluit.

---
id: linux-systemd-killmode-service
title: Systemd KillMode beoordelen bij processen die na stop blijven draaien
category: linux
subcategory: Systemd
description: Verklaart hoe systemd processen in de cgroup van een unit beëindigt.
kind: reference
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd, Linux, cgroups]
tags: [killmode, stop, process]
status: general
source: systemd.kill manual | https://www.freedesktop.org/software/systemd/man/latest/systemd.kill.html | general | 2026-12-01
---
## Stopgedrag onderzoeken

Systemd houdt processen van een unit in een control group bij. `KillMode=` bepaalt hoe processen bij stop worden behandeld; een achterblijvende child kan dus samenhangen met applicatiegedrag of een override.

```bash safe admin
systemctl show voorbeeld.service --property=KillMode,ControlGroup,MainPID
systemd-cgls --unit voorbeeld.service
```

Bekijk de effectieve unit en de complete process-tree voordat je handmatig een PID beëindigt. Een proces kan een child zijn die door de applicatie wordt beheerd of een onverwachte losgekoppelde taak.

Pas `KillMode=` niet alleen aan om een symptoom te verbergen. Een verkeerd stopbeleid kan achterblijvende processen of juist onverwachte beëindiging veroorzaken. Test de stop- en herstartprocedure in een gecontroleerde omgeving.

---
id: linux-pid-file-descriptor-limits
title: Open-filelimiet van een systemd-service controleren
category: linux
subcategory: Procesbeheer
description: Vergelijkt soft- en hardlimieten met het werkelijke descriptorverbruik van een dienst.
kind: troubleshooting
platform: Linux met systemd
difficulty: gemiddeld
tech: [Linux, systemd, file-descriptors]
tags: [nofile, limits, descriptors]
status: general
source: systemd.exec manual LimitNOFILE | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | general | 2026-12-01
---
## Limiet en verbruik vergelijken

Een applicatie kan nieuwe sockets of bestanden weigeren wanneer zij haar open-filelimiet bereikt. Vergelijk het aantal descriptors met de effectieve soft- en hardlimiet van het proces.

```bash safe admin
cat /proc/1234/limits
find /proc/1234/fd -maxdepth 1 -type l | wc -l
```

Vervang PID door de service-PID. Meet herhaaldelijk om groei te onderscheiden van een normale piek en controleer logs voor `Too many open files`. Onderzoek ook of descriptors na gebruik worden gesloten.

Verhoog de limiet pas na capaciteitsanalyse: per-proces limieten en systeembrede capaciteit moeten beide voldoende zijn. Een hogere limiet kan geheugengebruik en kernelresources vergroten. Wijzig via de beheerde unit of applicatieconfiguratie en test onder belasting.

---
id: linux-socket-file-descriptor-lek
title: Mogelijk file-descriptorlek in een langlopend proces beoordelen
category: linux
subcategory: Procesdiagnose
description: Gebruikt trends in descriptoraantallen om een groeiend lek van normale belasting te onderscheiden.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, procfs, lsof]
tags: [fd-leak, process, monitoring]
status: general
source: Linux man-pages project proc_pid_fd | https://man7.org/linux/man-pages/man5/proc_pid_fd.5.html | general | 2026-12-01
---
## Trend meten

Een momentopname met veel descriptors bewijst geen lek. Verzamel aantallen op vaste intervallen, leg workload en uptime vast en kijk of ongebruikte sockets of bestanden blijven oplopen.

```bash safe
find /proc/1234/fd -maxdepth 1 -type l | wc -l
```

Vervang de PID en houd rekening met toegangsbeperkingen. Gebruik `lsof -p` of `/proc/<pid>/fd` om typen en doelen te bekijken, maar filter gevoelige paden uit gedeelde rapporten.

Vergelijk de trend met `LimitNOFILE`, applicatiemetrics, restartgeschiedenis en trafficvolume. Escaleer met timestamps en bewijs naar de software-eigenaar. Een automatische restart kan symptomen tijdelijk wissen, maar ook transacties verbreken en de oorzaak verbergen.

---
id: linux-systemd-oom-kill-log
title: Systemd- en kernelmeldingen rond OOM-kills koppelen
category: linux
subcategory: Geheugendiagnose
description: Verzamelt kernel- en service-events om een OOM-kill aan host- of cgroupdruk te koppelen.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, systemd, OOM]
tags: [oom-killer, memory, logs]
status: general
source: Linux kernel OOM documentation | https://docs.kernel.org/mm/oom.html | general | 2026-12-01
---
## Events correleren

Een OOM-kill kan door hostbrede geheugendruk of een beperktere cgroup-limiet komen. Verzamel kernelmeldingen, unitlogs, memory counters en het tijdstip van de applicatiefout.

```bash safe admin
journalctl -k -b --grep='Out of memory|Killed process' --no-pager
systemctl status voorbeeld.service
```

Kernelmeldingen kunnen verschillen per versie en taal. Controleer ook `memory.events` voor cgroup v2 of de metrics van containerplatform. Een proces dat is beëindigd hoeft niet de grootste geheugengebruiker te zijn; de kernel kiest volgens zijn criteria.

Verhoog niet direct swap of limieten. Breng piekbelasting, reclaim, cache, workload en capaciteit in kaart en stem herstel af met de diensteneigenaar. Bewaar logs voordat ze roteren.

---
id: linux-core-dump-locatie-config
title: Core-dumpbeleid en opslaglocatie achterhalen
category: linux
subcategory: Procesdiagnose
description: Bepaalt of core dumps worden opgeslagen, doorgestuurd of beperkt door systeembeleid.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, systemd-coredump, core]
tags: [core-dump, crash, diagnostics]
status: general
source: Linux man-pages project core | https://man7.org/linux/man-pages/man5/core.5.html | general | 2026-12-01
---
## Dumpbeleid bekijken

Na een crash kan er een core dump zijn, maar kernelinstellingen, limieten, opslagruimte en `core_pattern` bepalen wat er gebeurt. Leg eerst de crashmelding en tijd vast.

```bash safe
ulimit -c
cat /proc/sys/kernel/core_pattern
coredumpctl list
```

Core dumps kunnen wachtwoorden, tokens, persoonsgegevens en interne data in geheugen bevatten. Behandel ze als gevoelige artefacten, beperk toegang en volg het incidentbeleid. Verander geen opslaginstelling voordat capaciteit en retentie zijn beoordeeld.

Als een dump nodig is, selecteer je de juiste PID en tijd en exporteer je naar een beschermde locatie. Analyseer die alleen met geautoriseerde tooling; verwijder de dump volgens bewaarbeleid na gebruik.

---
id: linux-systemd-cpuquota-monitor
title: CPU-throttling door systemd- of cgroupquota onderzoeken
category: linux
subcategory: Prestatieanalyse
description: Onderscheidt hoge CPU-vraag van tijdsbeperking door een ingestelde quota.
kind: troubleshooting
platform: Linux met systemd en cgroup v2
difficulty: gevorderd
tech: [Linux, cgroups, systemd]
tags: [cpu, throttling, quota]
status: general
source: systemd.resource-control manual | https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html | general | 2026-12-01
---
## Quota en druk vergelijken

Een proces kan CPU-capacity missen doordat de host verzadigd is of doordat de unit/container een quota heeft bereikt. Bekijk de effectieve unitinstellingen, CPU-statistieken en cgroup counters.

```bash safe admin
systemctl show voorbeeld.service --property=CPUQuota,CPUWeight,AllowedCPUs
systemd-cgtop
```

Op cgroup v2 kan `cpu.stat` throttlingcounters bevatten; het zichtbare pad hangt af van de namespace en runtime. Vergelijk counters over tijd en correleer met latency en workload.

Een hogere quota kan andere tenants benadelen. Controleer hostcapaciteit, prioriteit en platformbeleid voordat je limits wijzigt. Bevestig na een change dat de applicatie profiteert en de rest van de host gezond blijft.

---
id: linux-disk-latency-iostat-await
title: Opslaglatentie interpreteren met iostat
category: linux
subcategory: Prestatieanalyse
description: Leest wachttijd en queue-indicatoren zonder één metric als sluitend bewijs voor diskdruk te behandelen.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, sysstat, iostat]
tags: [disk, latency, iostat]
status: general
source: sysstat iostat manual | https://man7.org/linux/man-pages/man1/iostat.1.html | general | 2026-12-01
---
## Trends verzamelen

Gebruik meerdere metingen om te zien of opslagvertraging samenvalt met applicatielatency. `iostat`-velden verschillen in betekenis tussen device types; kijk naar trends en correlatie in plaats van een vaste universele grens.

```bash safe
iostat -xz 1 5
```

Controleer device, mount, virtualisatie- of SAN-laag en workload. Een hoge utilization op een parallelle SSD betekent niet hetzelfde als op een enkele draaiende disk. Verzamel ook filesystemruimte en relevante applicatiemetrics.

Installeer of gebruik sysstat volgens de lokale beheerprocedure. Een kort meetvenster kan een periodieke piek missen. Deel device- en volumenaamgegevens alleen binnen de beheergroep.

---
id: linux-df-du-mountverschil
title: Verschil tussen df en du op een mount onderzoeken
category: linux
subcategory: Opslagdiagnose
description: Verklaart waarom filesystemgebruik niet gelijk is aan zichtbare bestandsgroottes in een directory.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, df, du]
tags: [disk, df, du]
status: general
source: GNU Coreutils manual du | https://www.gnu.org/software/coreutils/manual/html_node/du-invocation.html | general | 2026-12-01
---
## Gebruik vergelijken

`df` rapporteert filesystemblokken; `du` telt zichtbare bestanden binnen een pad. Verschillen kunnen komen door open verwijderde files, snapshots, verborgen mountpunten, filesystemmetadata, reserveringen of rechten waardoor `du` niet alles kan lezen.

```bash safe admin
df -hT /pad
sudo du -xhd1 /pad
findmnt -R /pad
```

De opties van `du` kunnen per implementatie verschillen; controleer de lokale man-page. `-x` beperkt het tellen tot hetzelfde filesystem. Gebruik `lsof +L1` om open verwijderde bestanden te onderzoeken.

Verwijder geen bestanden alleen omdat `df` hoog staat. Identificeer eerst de mount, eigenaar en retentie. Na een gecontroleerde opruiming moet zowel filesystemruimte als applicatiegezondheid opnieuw worden gecontroleerd.

---
id: linux-inode-capaciteit-controleren
title: Inodecapaciteit van een filesystem monitoren
category: linux
subcategory: Opslagdiagnose
description: Maakt onderscheid tussen vrije bytes en beschikbare inodes bij foutmeldingen over nieuwe bestanden.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, df, filesystem]
tags: [inodes, disk, capacity]
status: general
source: GNU Coreutils manual df | https://www.gnu.org/software/coreutils/manual/html_node/df-invocation.html | general | 2026-12-01
---
## Bytes en inodes

Een filesystem kan nog vrije bytes hebben maar geen nieuwe files kunnen aanmaken wanneer inodes op zijn. Dit komt vaak voor bij zeer grote aantallen kleine bestanden of caches.

```bash safe
df -ih
df -hT
```

Vergelijk de mountpoints en bepaal welke directory het aantal bestanden veroorzaakt. Gebruik een beperkte scan en houd rekening met andere mounts. Verwijder geen cache- of spooldata zonder te weten welke applicatie die gebruikt.

Inodecapaciteit wordt vaak bepaald bij filesystemaanmaak en kan niet altijd eenvoudig online worden vergroot. Voor structurele groei kan een migratie naar een passend filesystem nodig zijn. Monitor zowel bytes als inodegebruik.

---
id: linux-apt-lock-wachtproces
title: APT-pakketlock door een actieve beheerder onderzoeken
category: linux
subcategory: Pakketbeheer
description: Voorkomt het verwijderen van lockbestanden terwijl pakketbeheer nog actief is.
kind: troubleshooting
platform: Debian en Ubuntu
difficulty: gemiddeld
tech: [APT, dpkg, Linux]
tags: [apt-lock, package-management, incident]
status: general
source: Debian apt-get manual | https://manpages.debian.org/apt-get | general | 2026-12-01
---
## Lockhouder identificeren

Een lock voorkomt dat twee pakketbeheerprocessen gelijktijdig de pakketdatabase wijzigen. Controleer welke taak de lock houdt en of unattended upgrades of een andere package manager bezig is.

```bash safe admin
ps -ef | grep -E 'apt|dpkg' | grep -v grep
sudo lsof /var/lib/dpkg/lock-frontend /var/lib/dpkg/lock
```

Verwijder lockbestanden niet handmatig om de foutmelding te omzeilen. Wacht tot de actieve transactie klaar is of volg de distributieprocedure voor een aantoonbaar vastgelopen pakketproces.

Na afloop controleer je de pakketstatus en eventuele half-geconfigureerde pakketten. Herstel met de ondersteunde apt/dpkg-procedure en bewaak de logs. Een geforceerde beëindiging kan de pakketdatabase inconsistent maken.

---
id: linux-repository-gpg-key-expiry
title: Expiratie van APT-repositorysleutels onderzoeken
category: linux
subcategory: Pakketbeheer
description: Scheidt een verlopen signing key van een onbereikbare repository of foutieve systeemklok.
kind: troubleshooting
platform: Debian en Ubuntu
difficulty: gemiddeld
tech: [APT, GPG, Linux]
tags: [repository, signing, gpg]
status: general
source: Debian Secure APT documentation | https://wiki.debian.org/SecureApt | general | 2026-12-01
---
## Foutbron scheiden

Een repository-update kan falen door een verlopen signing key, verkeerde klok, proxyfout of wijziging aan de repository. Lees de volledige apt-fout en identificeer de betrokken bron.

Controleer eerst `date -u`, de repositorydefinitie en de leveranciermelding via een vertrouwd kanaal. Vervang een key niet met een willekeurige download of `trusted=yes`; daarmee wordt de handtekeningcontrole ondermijnd.

Gebruik de actuele methode van de repository-eigenaar om signing keys te roteren en beperk de key tot de bedoelde repository waar de distributie dat ondersteunt. Test daarna een pakketlijstupdate en controleer dat signature-verificatie weer actief is.

---
id: linux-chrony-source-offset
title: Chrony-bronnen en offsets vergelijken
category: linux
subcategory: Tijdbeheer
description: Helpt een onjuiste of instabiele tijdbron onderscheiden van een algemene netwerkstoring.
kind: command
platform: Linux met chrony
difficulty: gemiddeld
tech: [chrony, NTP, Linux]
tags: [chrony, sources, offset]
status: general
source: chrony documentation chronyc | https://chrony-project.org/doc/4.6/chronyc.html | general | 2026-12-01
---
## Bronstatus bekijken

Chrony kan meerdere tijdbronnen kennen en kiest er één volgens kwaliteit en configuratie. Bekijk de bronnen, selectie en trackinggegevens voordat je servers wijzigt.

```bash safe admin
chronyc sources -v
chronyc tracking
```

Let op bronstatus, stratum, reachability en gemeten offset. Een bron met lage reachability kan door netwerkregels of DNS onbereikbaar zijn. Controleer of de host de goedgekeurde organisatiebronnen gebruikt.

Wijzig geen serverlijst zonder changegoedkeuring. Na een wijziging monitor je of de bron geselecteerd wordt en of de offset stabiel wordt. Grote klokcorrecties kunnen applicaties en logcorrelatie beïnvloeden.

---
id: linux-systemd-tmpfiles-opruimbeleid
title: Systemd-tmpfiles-opruimbeleid inspecteren vóór tijdelijke data wordt verwijderd
category: linux
subcategory: Systeembeheer
description: Toont welke tijdelijke paden volgens tmpfiles-configuratie worden aangemaakt of opgeschoond.
kind: command
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd, tmpfiles, Linux]
tags: [tmpfiles, cleanup, retention]
status: general
source: systemd-tmpfiles manual | https://www.freedesktop.org/software/systemd/man/latest/systemd-tmpfiles.html | general | 2026-12-01
---
## Regels eerst beoordelen

`systemd-tmpfiles` kan bestanden en directories aanmaken, permissies zetten en oude tijdelijke data opruimen. Een cleanup-regel kan applicatiedata raken als pad of leeftijd verkeerd is gekozen.

```bash safe admin
systemd-tmpfiles --cat-config
sudo systemd-tmpfiles --clean --dry-run
```

Beschikbaarheid van `--dry-run` hangt af van de geïnstalleerde versie; controleer de lokale man-page. Bekijk alle drop-ins en globpatronen. Voer cleanup nooit uit op een onbegrepen productieconfiguratie.

Pas retentie aan met eigenaar en bewaarbeleid. Test op een representatieve dataset en controleer welke paden worden geraakt. Bewaar geen secrets of persoonsgegevens in tijdelijke directories tenzij dat expliciet is toegestaan.

---
id: linux-file-permission-namei-path
title: Toegang geweigerd per directorycomponent onderzoeken met namei
category: linux
subcategory: Rechtenbeheer
description: Identificeert welke directory in een pad ontbrekende execute- of traversalrechten heeft.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, namei, permissions]
tags: [permissions, path, troubleshooting]
status: general
source: util-linux namei manual | https://man7.org/linux/man-pages/man1/namei.1.html | general | 2026-12-01
---
## Padcomponenten bekijken

Om een bestand te openen heeft een gebruiker doorgaans execute/traversalrecht nodig op iedere bovenliggende directory en de passende rechten op het bestand zelf. Eén `ls -l` op het eindbestand toont die volledige keten niet.

```bash safe
namei -l /srv/app/config/settings.conf
id gebruiker
```

Vergelijk de eigenaar, groep, mode en ACL's met de effectieve groepen van de gebruiker. Houd rekening met SELinux/AppArmor, mountopties en container namespaces; Unix-modebits zijn niet de enige toegangslaag.

Verhoog niet blind de rechten naar `777`. Corrigeer de kleinste benodigde component en test als de bedoelde gebruiker. Leg uit waarom een groep of ACL toegang krijgt en controleer dat gevoelige sibling-paden afgesloten blijven.

---
id: linux-file-immutable-attribute-check
title: Onverwacht niet-wijzigbaar bestand controleren op filesystemattributen
category: linux
subcategory: Bestandsbeheer
description: Onderzoekt immutable- of append-only-attributen wanneer normale eigenaarrechten niet volstaan.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, lsattr, chattr]
tags: [immutable, attributes, filesystem]
status: general
source: Linux man-pages project chattr | https://man7.org/linux/man-pages/man1/chattr.1.html | general | 2026-12-01
---
## Attributen uitlezen

Een bestand kan niet wijzigbaar zijn ondanks passende eigenaar- en schrijfrechten door een filesystemattribuut zoals immutable of append-only. Controleer het attribuut en de opslagcontext voordat je rechten verandert.

```bash safe admin
lsattr /pad/naar/bestand
```

Ondersteuning en betekenis van attributen verschillen per filesystem en kernel. Kijk naar configuration management, image-hardening en de applicatie die de instelling heeft aangebracht.

Verwijder een attribuut niet zonder goedkeuring: het kan een bewuste integriteitscontrole zijn. Als een wijziging gerechtvaardigd is, documenteer de oorspronkelijke waarde, pas die gericht aan en herstel de bescherming wanneer het onderhoud klaar is.

---
id: linux-sudo-last-authentication-log
title: Laatste sudo-authenticatie en beheeracties in logs correleren
category: linux
subcategory: Audit en logging
description: Verbindt sudo-gebruik met journald of authenticatielogs voor incident- en wijzigingscontrole.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [sudo, journalctl, Linux]
tags: [sudo, audit, logs]
status: general
source: sudo manual logging | https://www.sudo.ws/docs/man/sudo.man/ | general | 2026-12-01
---
## Auditspoor opbouwen

Sudo kan beheeracties registreren in journald of distributiespecifieke authenticatielogs. De locatie en detailgraad hangen af van sudo-configuratie en loggingbeleid.

```bash safe admin
journalctl _COMM=sudo --since today --no-pager
```

Controleer ook `/var/log/auth.log` of `/var/log/secure` indien de distributie die gebruikt. Correlatie op gebruiker, tijd en commando helpt een wijziging aan een ticket te koppelen, maar een logregel alleen bewijst niet wie achter een gedeeld account zat.

Bewaar logs volgens beleid en voorkom dat commandline-argumenten met secrets worden opgeslagen. Als logging ontbreekt, escaleer naar het team dat sudoers en centrale auditconfiguratie beheert; schakel geen extra logging in zonder privacy- en opslagimpact te beoordelen.

---
id: linux-network-interface-renew-dhcp
title: DHCP-lease op Linux onderzoeken zonder netwerkverbinding te verliezen
category: linux
subcategory: Netwerkdiagnose
description: Controleert DHCP-clientstatus en leasegegevens voordat een lease opnieuw wordt aangevraagd.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, DHCP, NetworkManager]
tags: [dhcp, lease, network]
status: general
source: NetworkManager nmcli documentation | https://networkmanager.pages.freedesktop.org/NetworkManager/NetworkManager/nmcli.html | general | 2026-12-01
---
## Leasegegevens bekijken

Begin met IP-adres, prefix, gateway, DNS en de actieve NetworkManager-verbinding. Een handmatige release kan de remote sessie verliezen, dus voer die niet uit als de machine alleen via die interface bereikbaar is.

```bash safe
nmcli device show
ip address show
ip route
```

Vergelijk leasegegevens met het bedoelde VLAN en DHCP-scope. Controleer of het probleem één host betreft of meerdere clients in dezelfde scope. Bekijk serverlease- en switchpoortinformatie met de netwerkbeheerder.

Renew of reconnect alleen in een goedgekeurd venster met consoletoegang waar nodig. Na herstel test je naamresolutie en bereikbaarheid afzonderlijk. Noteer oud en nieuw adres en tijdstip.

---
id: linux-dns-cache-nscd-systemd-resolved
title: Lokale DNS-cachelagen identificeren vóór cacheflush
category: linux
subcategory: DNS-diagnose
description: Onderscheidt resolver, systemd-resolved en applicatiecache wanneer antwoorden verschillen.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, DNS, systemd-resolved]
tags: [dns-cache, resolver, troubleshooting]
status: general
source: systemd-resolved manual | https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html | general | 2026-12-01
---
## Cachelaag aanwijzen

Een DNS-antwoord kan worden gecachet door systemd-resolved, nscd, een lokale proxy of de applicatie. Controleer eerst welke resolver `/etc/resolv.conf` aanwijst en welke service actief is.

```bash safe
readlink -f /etc/resolv.conf
resolvectl status
getent ahosts voorbeeld.invalid
```

Vergelijk met een expliciete `dig`-query naar de bedoelde resolver. Een cacheflush kan tijdelijk helpen, maar wist bewijs en verbergt een upstream-record- of TTL-probleem. Flush alleen wanneer de beheerprocedure dat toestaat.

Als antwoorden per interface verschillen, onderzoek split DNS en VPN-profielen. Noteer naam, recordtype, resolver, TTL en tijdstip in het ticket.

---
id: linux-file-transfer-scp-symlink
title: Symlinkgedrag bij scp en sftp voor overdracht beoordelen
category: linux
subcategory: Bestandsbeheer
description: Voorkomt dat een bestandsoverdracht een ander pad volgt dan de beheerder verwacht.
kind: reference
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, scp, sftp]
tags: [scp, sftp, symlink]
status: general
source: OpenSSH scp manual | https://man.openbsd.org/scp | general | 2026-12-01
---
## Paden en links controleren

Overdrachtgedrag kan verschillen tussen `scp`-versies, SFTP-protocol en opties. Controleer bron en doel met `realpath`, eigenaarschap en symlinks voordat gevoelige data wordt gekopieerd.

```bash safe
stat bestand
readlink -f bestand
```

Gebruik expliciete, beperkte paden en inspecteer de uiteindelijke doelmap. Als symbolische links onderdeel van de dataset zijn, bepaal dan of de overdracht de link zelf of de inhoud moet meenemen en controleer de relevante clientopties in de lokale man-page.

Gebruik voor grote of herhaalbare transfers een procedure met checksum, logging en foutcontrole. Verwijder bronbestanden niet automatisch na een succesvolle clientmelding; verifieer eerst de bestemming en toegangsrechten.

---
id: linux-syslog-forwarding-status
title: Lokale logforwarding naar een centrale syslogserver controleren
category: linux
subcategory: Logging
description: Verifieert serviceconfiguratie, bestemming en transport voordat ontbrekende centrale logs worden onderzocht.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, rsyslog, syslog]
tags: [syslog, forwarding, observability]
status: general
source: rsyslog documentation | https://www.rsyslog.com/doc/ | general | 2026-12-01
---
## Forwarding controleren

Controleer of een logdaemon actief is, welke configuratiebestanden worden ingelezen en of een forwarding-regel naar de verwachte bestemming verwijst.

```bash safe admin
systemctl status rsyslog
journalctl -u rsyslog --since '-30 min' --no-pager
```

Inspecteer de config zonder secrets of interne adressen onnodig te delen. Controleer DNS, route, firewall en gekozen transport. Een succesvolle lokale write bewijst niet dat de centrale collector de boodschap accepteerde.

Test met een goedgekeurde, herkenbare testmelding en volg die end-to-end naar de collector. Pas geen forwarding-protocol of TLS-instelling aan zonder afstemming met het loggingplatform. Bewaar lokale logs volgens retentiebeleid tijdens de diagnose.

---
id: linux-file-integrity-ctime-mtime
title: mtime, ctime en inodewijzigingen bij bestandsanalyse onderscheiden
category: linux
subcategory: Forensische basis
description: Legt uit welke timestamps bestandstijd, metadatawijziging en creatietijd representeren.
kind: concept
platform: Linux
difficulty: gemiddeld
tech: [Linux, stat, filesystems]
tags: [timestamps, forensics, inode]
status: general
source: Linux man-pages project stat | https://man7.org/linux/man-pages/man2/stat.2.html | general | 2026-12-01
---
## Timestamps interpreteren

`mtime` geeft de wijzigingstijd van bestandsinhoud aan; `ctime` is de laatste wijziging van inode-metadata, zoals rechten of eigenaar. `ctime` is geen betrouwbare creatiedatum. Ondersteuning voor birth time hangt af van filesystem en tools.

```bash safe
stat bestand
```

Gebruik timestamps als één aanwijzing en correleer met auditlogs, backups, package logs en applicatie-events. Klokafwijkingen, kopiëren, restore en tools die timestamps behouden kunnen de tijdlijn beïnvloeden.

Voor incidentrespons behoud je het origineel en maak je een forensisch verantwoorde kopie volgens beleid. Een gewone `stat`-uitvoer is geen chain-of-custody-bewijs en kan veranderen als het bestand wordt aangeraakt.

---
id: linux-pakket-signature-verificatie
title: Pakketondertekening niet omzeilen bij repositoryproblemen
category: linux
subcategory: Pakketbeheer
description: Geeft een diagnosevolgorde voor signaturefouten zonder pakketvalidatie uit te schakelen.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, package managers, GPG]
tags: [signatures, packages, supply-chain]
status: general
source: Debian Secure APT documentation | https://wiki.debian.org/SecureApt | general | 2026-12-01
---
## Vertrouwensketen behouden

Een signaturefout kan wijzen op een verlopen sleutel, verkeerde klok, proxy die content wijzigt, verkeerde repository of een echte integriteitsafwijking. Noteer de exacte melding en betrokken repository.

Controleer klok, repository-URL, sleutelherkomst en officiële release-informatie via een vertrouwd kanaal. Gebruik geen opties die authenticatie uitschakelen om de update toch door te voeren. Controleer ook of een TLS-inspectieproxy of mirrorconfiguratie een onverwachte metadatafile aanbiedt.

Pas keys alleen bij volgens de documentatie van de repository-eigenaar en beperk trust tot de bedoelde bron. Na herstel moet de package manager de metadata en pakketten weer verifiëren. Escaleer onverwachte signaturewijzigingen als mogelijk supply-chain-incident.

---
id: linux-hostname-dns-consistency
title: Linux-hostnaam, DNS-record en reverse lookup vergelijken
category: linux
subcategory: Netwerkbeheer
description: Spoort mismatch op tussen lokale hostnaam, forward DNS en PTR-records.
kind: troubleshooting
platform: Linux
difficulty: beginner
tech: [Linux, DNS, hostnamectl]
tags: [hostname, dns, ptr]
status: general
source: systemd hostnamectl manual | https://www.freedesktop.org/software/systemd/man/latest/hostnamectl.html | general | 2026-12-01
---
## Naamconsistentie controleren

Een mismatch tussen statische hostnaam, DNS A/AAAA en reverse PTR kan certificaten, logging, Kerberos of monitoring beïnvloeden. Leg eerst de lokale configuratie en gebruikte resolver vast.

```bash safe
hostnamectl status
getent hosts "$(hostname -f)"
```

Vergelijk forward en reverse records met de DNS-beheerbron en het IP-plan. Een reverse lookup kan door split DNS of ontbrekende PTR anders reageren dan forward lookup. Wijzig DNS niet lokaal als de centrale zone leidend is.

Na goedgekeurde aanpassing controleer je de hostnaam en DNS vanaf de relevante netwerken. Vermijd hernoemen van een productiehost zonder afhankelijkheden zoals certificaten, monitoring, clusterlidmaatschap en backups te inventariseren.

---
id: linux-dns-ttl-cache-propagatie
title: DNS-TTL meenemen bij wijziging en cachediagnose
category: linux
subcategory: DNS-diagnose
description: Voorkomt dat een correcte DNS-aanpassing als mislukt wordt gezien terwijl oude cacheantwoorden nog geldig zijn.
kind: concept
platform: Linux
difficulty: gemiddeld
tech: [DNS, Linux, dig]
tags: [ttl, cache, dns-change]
status: general
source: BIND 9 dig manual | https://bind9.readthedocs.io/en/latest/manpages.html#dig-dns-lookup-utility | general | 2026-12-01
---
## TTL en resolvers

Een resolver mag een antwoord gedurende de TTL cachen. Na een DNS-wijziging kunnen clients dus tijdelijk verschillende antwoorden zien. De wachttijd hangt af van eerdere TTL, resolvercache en applicatiecache.

```bash safe
dig voorbeeld.invalid A
dig @192.0.2.53 voorbeeld.invalid A
```

Vergelijk authoritative en recursieve antwoorden via de goedgekeurde resolvers en noteer TTL's. Gebruik documentatie-IP's niet als productievoorbeeld. Een lage TTL instellen vlak vóór een wijziging helpt niet met caches die de oude hogere TTL al hebben opgehaald.

Plan DNS-wijzigingen met vooraf verlaagde TTL waar nodig en houd rekening met rollback. Flush clients alleen als dat veilig en toegestaan is; cachegedrag van applicaties kan apart bestaan.

---
id: linux-systemd-unit-logging-stdout
title: Stdout- en stderr-logging van systemd-services controleren
category: linux
subcategory: Logging
description: Bepaalt of applicatie-uitvoer in journald terechtkomt of naar een andere bestemming wordt gestuurd.
kind: reference
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, journald, Linux]
tags: [stdout, stderr, logging]
status: general
source: systemd.exec manual StandardOutput | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | general | 2026-12-01
---
## Uitvoerbestemming

Systemd kan stdout en stderr naar journald, een bestand, syslog, een socket of `/dev/null` sturen. Een lege `journalctl -u`-uitvoer kan dus door configuratie komen, niet alleen doordat de applicatie geen meldingen schrijft.

```bash safe admin
systemctl show voorbeeld.service --property=StandardOutput,StandardError
systemctl cat voorbeeld.service
```

Controleer effectieve drop-ins en app-logconfiguratie. Bij logs naar bestand gelden rotatie, rechten en schijfruimte apart. Wijzig de bestemming alleen na afstemming met observability en bewaarbeleid.

Test na een change met een goedgekeurde health check en bevestig dat de centrale logging de nieuwe berichten ontvangt. Deel geen gevoelige stdout-inhoud zonder filtering.

---
id: linux-ip-link-mtu-mismatch
title: MTU-mismatch tussen Linux-interface en tunnelpad onderzoeken
category: linux
subcategory: Netwerkdiagnose
description: Herkent pakketgrootteproblemen die vooral bij grotere payloads of VPN-verkeer optreden.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, MTU, VPN]
tags: [mtu, fragmentation, network]
status: general
source: iproute2 ip-link manual | https://man7.org/linux/man-pages/man8/ip-link.8.html | general | 2026-12-01
---
## Interface en pad vergelijken

Een MTU-probleem kan kleine pings laten slagen terwijl HTTPS, VPN of grote bestandsoverdrachten vastlopen. Vergelijk de interface-MTU met VLAN-, tunnel- en upstreamconfiguratie.

```bash safe
ip link show
ip route get 203.0.113.10
```

Gebruik toegestane tests die packet-too-big/fragmentation behavior respecteren. Verlaag MTU niet globaal zonder de impact op alle routes te beoordelen. Een tunnel kan extra headers toevoegen en daardoor een lagere effectieve MTU hebben.

Correlleer client, tunnel endpoint en netwerkapparatuur. Leg de exacte bestemming, protocol en payloadgrootte vast en stem een permanente aanpassing met netwerkbeheer af.

---
id: linux-socket-ephemeral-ports
title: Uitputting van tijdelijke TCP-poorten onderzoeken
category: linux
subcategory: Netwerkdiagnose
description: Onderzoekt veel uitgaande verbindingen en TIME_WAIT voordat kernelbereiken worden gewijzigd.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, TCP, ss]
tags: [ephemeral-ports, tcp, sockets]
status: general
source: Linux kernel IP sysctl documentation | https://docs.kernel.org/networking/ip-sysctl.html | general | 2026-12-01
---
## Verbindingen tellen

Een client kan tijdelijk geen uitgaande verbinding maken als beschikbare lokale poorten of NAT-state onder druk staan. Controleer sockets per toestand, bestemming en proces voordat je kernelparameters verandert.

```bash safe admin
ss -s
ss -tan state time-wait
cat /proc/sys/net/ipv4/ip_local_port_range
```

Een groot aantal `TIME_WAIT`-sockets is niet op zichzelf fout; het is onderdeel van TCP-afhandeling. Kijk naar verbindingssnelheid, hergebruik, applicatiepooling en NAT/firewalllimieten.

Verander geen port range of TCP-tuning op basis van één momentopname. Verzamel trenddata en werk samen met applicatie- en netwerkbeheer. Na een aanpassing monitor je retries, latency en kernel metrics.

---
id: linux-fstrim-timer-status
title: Periodieke fstrim-timerstatus controleren
category: linux
subcategory: Opslagbeheer
description: Controleert of de distributie periodieke discard-taken plant en wanneer die voor het laatst liepen.
kind: command
platform: Linux met systemd
difficulty: beginner
tech: [Linux, systemd, fstrim]
tags: [fstrim, timer, storage]
status: general
source: util-linux fstrim manual | https://man7.org/linux/man-pages/man8/fstrim.8.html | general | 2026-12-01
---
## Timerstatus bekijken

Veel distributies kunnen periodieke TRIM via een systemd-timer uitvoeren. Controleer eerst of de timer bestaat en actief is in plaats van handmatig een trim op elk volume te starten.

```bash safe admin
systemctl status fstrim.timer
systemctl list-timers --all | grep fstrim
```

De unitnaam en standaardinstelling verschillen per distributie. Bekijk de effectieve unit en de onderliggende storageondersteuning. Een timer die niet actief is hoeft niet automatisch een storing te betekenen als de storageprovider een andere aanpak voorschrijft.

Wijzig of activeer de timer via configuration management en changebeheer. Controleer na uitvoering logs, mountscope en performance-impact.

---
id: linux-systemd-masked-service
title: Gemaskeerde systemd-service herkennen en veilig herstellen
category: linux
subcategory: Systemd
description: Onderscheidt een disabled service van een masked unit die niet gestart kan worden.
kind: troubleshooting
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, Linux]
tags: [masked, service, systemd]
status: general
source: systemctl manual | https://www.freedesktop.org/software/systemd/man/latest/systemctl.html | general | 2026-12-01
---
## Unittoestand bepalen

Een `disabled` unit kan handmatig starten; een `masked` unit is doorgaans gekoppeld aan `/dev/null` en kan niet worden gestart totdat de mask is opgeheven. Een mask kan een bewuste beveiligings- of beheerkeuze zijn.

```bash safe
systemctl is-enabled voorbeeld.service
systemctl status voorbeeld.service
systemctl cat voorbeeld.service
```

Controleer wie de mask heeft ingesteld en of een package- of hardening-baseline dit vereist. Unmask niet als snelle workaround zonder goedkeuring. Een andere unit met dezelfde functionaliteit kan de bedoelde vervanging zijn.

Na goedgekeurde restore inspecteer je unitbestand, dependencies en logs. Start pas na verificatie van de gewenste versie en configuratie.

---
id: linux-systemd-startlimit-reset
title: Startlimiet van een systemd-unit beoordelen vóór reset
category: linux
subcategory: Systemd
description: Voorkomt dat een startlimiet steeds opnieuw wordt gereset terwijl de onderliggende servicefout blijft bestaan.
kind: troubleshooting
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, Linux]
tags: [startlimit, restart, systemd]
status: general
source: systemd.unit manual StartLimit | https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html | general | 2026-12-01
---
## Fout oplossen vóór reset

Een startlimiet beschermt de host tegen een service die herhaaldelijk faalt. Bekijk de laatste exitstatus, logs, restartinstellingen en dependencies voordat je de teller reset.

```bash safe admin
systemctl status voorbeeld.service
journalctl -u voorbeeld.service -b --no-pager
systemctl show voorbeeld.service --property=NRestarts,Result,ExecMainStatus
```

Na een oorzaakgerichte correctie kan `systemctl reset-failed` de failed toestand opruimen. Gebruik dit niet als automatische lus; herhaald resetten kan een crash-loop verbergen en de host belasten.

Controleer na reset één gecontroleerde start en observeer de service. Verhoog startlimieten alleen als workloadgedrag en herstelbeleid dat rechtvaardigen.

---
id: linux-mount-options-nodev-nosuid
title: nodev, nosuid en noexec-mountopties doelgericht toepassen
category: linux
subcategory: Beveiliging
description: Verlaagt risico op verwisselbare of tijdelijke mounts met opties die passen bij het gebruik.
kind: concept
platform: Linux
difficulty: gevorderd
tech: [Linux, mount, hardening]
tags: [mount-options, hardening, filesystem]
status: general
source: Linux man-pages project mount | https://man7.org/linux/man-pages/man8/mount.8.html | general | 2026-12-01
---
## Mountdoel afstemmen

`nodev`, `nosuid` en `noexec` kunnen het risico van bepaalde mounts beperken, maar kunnen legitieme workloads breken. Bepaal eerst of het pad apparaatbestanden, setuid-programma's of uitvoerbare bestanden nodig heeft.

Controleer de actuele opties met `findmnt` en bekijk hoe de mount wordt beheerd: fstab, systemd, container-runtime of storageagent. Voeg hardeningopties toe via het beheerde configuratiepunt en test applicatiegedrag.

`noexec` alleen voorkomt niet elke manier waarop data kan worden geïnterpreteerd of via een andere interpreter uitgevoerd. Gebruik het als één laag binnen een bredere baseline, niet als volledige sandbox.

Documenteer uitzonderingen, eigenaar en herbeoordelingsdatum. Reboot- of remount-effecten moeten vóór uitvoering worden gecontroleerd.

---
id: linux-secure-delete-ssd-beperkingen
title: Beperkingen van bestand veilig verwijderen op SSD en snapshots
category: linux
subcategory: Gegevensbeheer
description: Verklaart waarom overschrijven geen betrouwbare verwijdergarantie geeft op SSD's, thin storage en snapshots.
kind: concept
platform: Linux
difficulty: gevorderd
tech: [Linux, storage, data-protection]
tags: [secure-delete, ssd, snapshots]
status: general
source: Linux kernel block layer documentation | https://docs.kernel.org/block/ | general | 2026-12-01
---
## Verwijdermethode afstemmen

Op moderne SSD's kunnen wear-leveling en remapping betekenen dat een overschreven bestand niet alle oude fysieke blokken bereikt. Snapshots, back-ups, RAID-caches en thin-provisioned storage kunnen extra kopieën behouden.

Gebruik voor gevoelige data encryptie en goedgekeurd key lifecycle-beleid vanaf het begin. Voor afvoer volg je de leverancier- en organisatieprocedure voor cryptographic erase of fysieke vernietiging, afhankelijk van medium en classificatie.

Een `rm`-opdracht verwijdert normaal een directory-entry en biedt geen garantie op veilige fysieke vernietiging. Pas geen zelfgeschreven wipe-script toe op productievolumes. Betrek security, storagebeheer en privacy bij een verwijderverzoek.

---
id: linux-systemd-automount-remote-storage
title: Systemd automount voor netwerkopslag beoordelen
category: linux
subcategory: Opslagbeheer
description: Legt uit hoe on-demand mounts bootvertraging kunnen verminderen en welke netwerkafhankelijkheden blijven gelden.
kind: concept
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd, NFS, CIFS]
tags: [automount, network-storage, boot]
status: general
source: systemd.mount manual | https://www.freedesktop.org/software/systemd/man/latest/systemd.mount.html | general | 2026-12-01
---
## On-demand mount

Een automount-unit kan een remote filesystem pas activeren wanneer een pad wordt benaderd. Dit kan de boot minder afhankelijk maken van een direct beschikbare share, maar eerste toegang kan alsnog wachten of falen bij netwerkproblemen.

Controleer de bijbehorende `.mount` en `.automount`-units, idle timeout, netwerkafhankelijkheden en authenticatie. Test zowel een werkende server als een onbereikbare server. Bepaal wat de applicatie doet wanneer de mount ontbreekt.

Een automount is geen caching- of beschikbaarheidsoplossing. Voor stateful applicaties moet de service-eigenaar begrijpen hoe reconnect en stale handles worden behandeld. Documenteer welke units en paden het remote opslagpunt gebruiken.

---
id: linux-process-priority-nice-impact
title: Nice-prioriteit van processen beoordelen vóór aanpassing
category: linux
subcategory: Prestatieanalyse
description: Verklaart hoe CPU-plannerprioriteit samenhangt met rechten, workloads en andere resourcebeperkingen.
kind: concept
platform: Linux
difficulty: gemiddeld
tech: [Linux, nice, scheduler]
tags: [nice, cpu, priority]
status: general
source: Linux man-pages project nice | https://man7.org/linux/man-pages/man1/nice.1.html | general | 2026-12-01
---
## Prioriteit in context

Een nice-waarde beïnvloedt de relatieve CPU-planningsprioriteit van normale processen. Het verhoogt geen CPU-capaciteit en lost geen I/O-wachttijd, geheugendruk of cgroupquota op.

```bash safe
ps -eo pid,ni,pri,comm --sort=-%cpu | head
```

Controleer eerst de bottleneck en de eigenaar van het proces. Een prioriteitswijziging kan latency van andere workloads verslechteren. In containers of systemd-units kunnen CPU weights en quotas de uitkomst beïnvloeden.

Pas `nice` of `renice` alleen toe met goedkeuring en een terugvalwaarde. Meet voor en na met dezelfde workload en beoordeel ook service-level metrics.

---
id: linux-locale-time-format-diagnose
title: Locale-instellingen onderzoeken bij datum- en sorteerafwijkingen
category: linux
subcategory: Systeembeheer
description: Onderscheidt locale-gedrag van timezone- en applicatieproblemen in scripts en rapporten.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, locale]
tags: [locale, encoding, dates]
status: general
source: Linux man-pages project locale | https://man7.org/linux/man-pages/man1/locale.1.html | general | 2026-12-01
---
## Effectieve locale bekijken

Locale bepaalt onder meer taal, sorteerregels, decimaalnotatie en character encoding. Twee hosts kunnen dezelfde tekst anders sorteren of een datum anders formatteren.

```bash safe
locale
locale -a
```

Vergelijk `LANG` en `LC_*`-variabelen in de interactieve shell, cron-taak en systemd-service. Tijdzone wordt apart beheerd en kan een datumafwijking veroorzaken zonder dat locale verschilt.

Gebruik voor machineleesbare data vaste formaten en expliciete locale waar nodig. Wijzig globale locale-instellingen alleen na compatibiliteitstest; legacy-applicaties kunnen op een specifieke encoding vertrouwen.

---
id: linux-utf8-encoding-foutdiagnose
title: UTF-8- en encodingproblemen in Linux-bestanden diagnosticeren
category: linux
subcategory: Bestandsbeheer
description: Controleert bestandstype, locale en bytes wanneer tekst onleesbaar of verkeerd gesorteerd verschijnt.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, file, iconv]
tags: [utf8, encoding, text]
status: general
source: GNU Coreutils manual file | https://www.gnu.org/software/coreutils/manual/html_node/file-invocation.html | general | 2026-12-01
---
## Inhoud en omgeving vergelijken

Tekst die verkeerd wordt weergegeven kan een encodingmismatch zijn, maar ook een terminalfont, locale of binaire file. Inspecteer het bestandstype en locale voordat je converteert.

```bash safe
file -bi bestand.txt
locale charmap
```

Maak een kopie voordat je conversie uitvoert en controleer bytes of representatieve regels. Een automatische encodingdetectie is een aanwijzing, geen garantie. Conversie kan tekens verliezen als de bronencoding verkeerd wordt gekozen.

Gebruik UTF-8 waar de applicatie dat ondersteunt en documenteer uitzonderingen. Deel gevoelige bestandsinhoud niet in een publieke online converter.

---
id: linux-service-port-conflict
title: Service start niet door een bezette poort onderzoeken
category: linux
subcategory: Netwerkdiagnose
description: Koppelt een bindfout aan een bestaand proces voordat een listener wordt gestopt of verplaatst.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, ss, systemd]
tags: [port-conflict, sockets, services]
status: general
source: Linux man-pages project ss | https://man7.org/linux/man-pages/man8/ss.8.html | general | 2026-12-01
---
## Poortbezitter identificeren

Een service kan stoppen met een bindfout als het gewenste adres en poort al door een ander proces worden gebruikt. Bekijk eerst protocol, adres, poort, PID en service-eigenaar.

```bash safe admin
sudo ss -lntup
systemctl status voorbeeld.service
```

Controleer of een oude instance, socket-activation unit, containerproxy of andere applicatie de listener bezit. Stop het proces niet voordat afhankelijkheden en impact zijn bevestigd.

Mogelijke oplossingen zijn een configuratiecorrectie, gecontroleerde stop van de oude instance of een goedgekeurde poortwijziging. Test daarna lokaal en vanaf een geautoriseerde client en werk de servicecatalogus bij.

---
id: linux-systemd-socket-activation
title: Systemd-socketactivatie herkennen bij een onverwachte poortlistener
category: linux
subcategory: Systemd
description: Verklaart hoe een .socket-unit een verbinding kan accepteren vóór de service zelf start.
kind: concept
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd, sockets, Linux]
tags: [socket-activation, units, ports]
status: general
source: systemd.socket manual | https://www.freedesktop.org/software/systemd/man/latest/systemd.socket.html | general | 2026-12-01
---
## Socket en service koppelen

Bij socketactivatie beheert systemd een socket-unit en start die de gekoppelde service wanneer verkeer arriveert. `ss` kan dus een listener tonen terwijl het serviceproces nog niet actief is.

```bash safe
systemctl list-sockets --all
systemctl status voorbeeld.socket
```

Controleer de `.socket`-unit, gekoppelde service, bindadres en activeringsstatus. Een stop van alleen de service kan de socket actief laten en de service bij volgende verbinding opnieuw starten.

Wijzig de socketconfiguratie via de beheerde unit en valideer die voor herstart. Controleer na wijziging zowel listener als servicegedrag. Dit patroon is nuttig voor beheer, maar kan onverwachte verbindingen geven als het bindadres te breed is.

---
id: linux-networkmanager-dns-priority
title: DNS-prioriteit tussen NetworkManager-verbindingen beoordelen
category: linux
subcategory: DNS-diagnose
description: Helpt uiteenlopende DNS-antwoorden bij VPN en meerdere netwerkinterfaces verklaren.
kind: troubleshooting
platform: Linux met NetworkManager
difficulty: gevorderd
tech: [NetworkManager, DNS, Linux]
tags: [vpn, dns-priority, split-dns]
status: general
source: NetworkManager documentation DNS settings | https://networkmanager.pages.freedesktop.org/NetworkManager/NetworkManager/nm-settings-nmcli.html | general | 2026-12-01
---
## Connectionprofielen vergelijken

Bij meerdere actieve verbindingen kunnen DNS-servers en zoekdomeinen per profiel zijn ingesteld. Een VPN kan split DNS toepassen en alleen bepaalde domeinen naar interne resolvers sturen.

```bash safe
nmcli device show
resolvectl status
```

Controleer actieve profielen, DNS-prioriteit, domeinroutes en de resolver die een query daadwerkelijk gebruikt. Vergelijk een interne naam met een externe naam en vermijd een brede query naar een resolver die niet voor dat domein bedoeld is.

Wijzig DNS-prioriteit niet zonder VPN- en securitybeheer; een fout kan interne namen lekken naar publieke resolvers of interne diensten onbereikbaar maken. Test na verandering zowel split DNS als internetresolutie.

---
id: linux-chronyd-service-dependency
title: Chrony-service en timesyncd-conflict opsporen
category: linux
subcategory: Tijdbeheer
description: Identificeert dubbele NTP-clients die concurreren om de systeemklok.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [chrony, systemd-timesyncd, Linux]
tags: [ntp, service-conflict, clock]
status: general
source: chrony documentation | https://chrony-project.org/documentation.html | general | 2026-12-01
---
## Actieve tijdclients inventariseren

Verschillende tijdclients tegelijk kunnen onverwachte status of bronkeuze opleveren. Inventariseer actieve services en welke service door de distributie als primaire synchronisatie is bedoeld.

```bash safe admin
systemctl --type=service --state=running | grep -E 'chrony|timesyncd|ntp'
timedatectl status
```

Controleer package state, unit enablement en de configuratie van de gekozen client. Stop een service niet zomaar; domein- of platformbeleid kan ervan afhankelijk zijn.

Laat het beheerteam één bedoelde time-service configureren en bevestig daarna bronselectie, offset en synchronisatiestatus. Documenteer welke component verantwoordelijk is voor tijdbeheer.

---
id: linux-backup-restore-permissions
title: Eigenaarschap en rechten na bestandsherstel valideren
category: linux
subcategory: Back-up en herstel
description: Controleert metadata, ACL's en labels na restore voordat een applicatie weer schrijft.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, backup, permissions]
tags: [restore, ownership, acl]
status: general
source: GNU tar manual permissions | https://www.gnu.org/software/tar/manual/html_node/Attributes.html | general | 2026-12-01
---
## Metadata na restore

Een bestand kan inhoudelijk zijn teruggezet maar onbruikbaar blijven door UID/GID, mode, ACL, SELinux-label of extended attributes. Vergelijk de herstelde metadata met de back-upregistratie en de doelhost.

```bash safe admin
stat /pad/naar/bestand
getfacl /pad/naar/bestand
ls -Z /pad/naar/bestand
```

Niet elke backupmethode bewaart alle metadata en niet iedere host gebruikt dezelfde ID-mapping. Pas eigenaarschap niet recursief toe zonder te begrijpen welke gebruikers en datasets worden geraakt.

Na herstel test je met de daadwerkelijke serviceaccount, controleer je toegang en schrijf je het herstelresultaat in het dossier. Behoud de vorige toestand totdat de eigenaar de applicatie heeft geaccepteerd.

---
id: linux-rsync-acl-xattr-preservation
title: ACL's en extended attributes bij rsync-back-up meenemen
category: linux
subcategory: Back-up en herstel
description: Maakt zichtbaar dat een kopie zonder passende opties toegangsmetadata kan verliezen.
kind: reference
platform: Linux
difficulty: gevorderd
tech: [Linux, rsync, ACL]
tags: [rsync, acl, xattr]
status: general
source: rsync manual archive options | https://rsync.samba.org/ftp/rsync/rsync.1.html | general | 2026-12-01
---
## Metadata-eisen bepalen

Een eenvoudige file copy kan ACL's, eigenaar, groep, timestamps of extended attributes niet behouden. Bepaal welke metadata voor applicatieherstel en security belangrijk is voordat je een back-upopdracht kiest.

Rsync-opties zoals archive mode en specifieke ACL/xattr-opties hebben vereisten voor rechten en doelbestandssysteem. Controleer de man-page van de geïnstalleerde versie en voer een restoretest uit; een succesvolle synchronisatie bewijst niet dat metadata behouden is.

Bewaar back-ups op een passende, toegangsbeperkte bestemming en documenteer ID-mapping tussen systemen. Test herstel met least privilege en vergelijk mode, eigenaar, ACL en labels.

---
id: linux-systemd-reload-vs-restart
title: Systemd daemon-reload en service-restart onderscheiden
category: linux
subcategory: Systemd
description: Verduidelijkt welke actie nodig is na unitwijzigingen en welke impact een applicatierestart heeft.
kind: concept
platform: Linux met systemd
difficulty: beginner
tech: [systemd, Linux]
tags: [daemon-reload, restart, operations]
status: general
source: systemctl manual daemon-reload | https://www.freedesktop.org/software/systemd/man/latest/systemctl.html | general | 2026-12-01
---
## Juiste actie kiezen

Na wijziging van een unitbestand moet de systemd-manager configuratie opnieuw inlezen met `daemon-reload`. Dat herstart de applicatieservice niet vanzelf. Een service restart beëindigt en start het proces opnieuw en kan gebruikersimpact geven.

```bash safe admin
sudo systemctl daemon-reload
systemctl cat voorbeeld.service
```

Controleer eerst of de wijziging correct is samengevoegd en plan daarna een service restart als de nieuwe instelling runtime vereist. Sommige instellingen werken pas na herstart; andere wijzigen het gedrag bij de volgende activatie.

Leg onderscheid vast in het changeplan. Verwar `reload` van de applicatieservice niet met `daemon-reload`; de eerste vraagt de service zelf om configuratie opnieuw te lezen en wordt alleen ondersteund als de service dat implementeert.

---
id: linux-process-environment-proc-environ
title: Omgevingsvariabelen van een proces veilig inspecteren
category: linux
subcategory: Procesdiagnose
description: Helpt procesomgeving vergelijken met de verwachte serviceconfiguratie en beschermt secretwaarden.
kind: command
platform: Linux
difficulty: gevorderd
tech: [Linux, procfs]
tags: [environment, procfs, secrets]
status: general
source: Linux man-pages project proc_pid_environ | https://man7.org/linux/man-pages/man5/proc_pid_environ.5.html | general | 2026-12-01
---
## Omgeving gericht vergelijken

`/proc/<pid>/environ` kan laten zien welke omgevingsvariabelen bij processtart aanwezig waren, voor zover toegangsbeleid dat toestaat. Deze uitvoer kan credentials, tokens of interne endpoints bevatten.

```bash safe admin
sudo tr '\0' '\n' < /proc/1234/environ
```

Vervang de PID door het juiste proces en filter gevoelige waarden voordat je resultaten opslaat of deelt. De omgeving is niet altijd de huidige volledige applicatiestatus; een proces kan waarden intern aanpassen en child-processen anders starten.

Vergelijk relevante variabelen met systemd-unit, environment file of orchestratorconfiguratie. Wijzig secrets via het beheerde secretproces, niet door een draaiend procesbestand handmatig te manipuleren.

---
id: linux-kernel-module-loaded-inventaris
title: Geladen kernelmodules inventariseren bij driverproblemen
category: linux
subcategory: Hardware en kernel
description: Controleert geladen modules, versies en kernelmeldingen zonder een driver direct uit te laden.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, lsmod, modinfo]
tags: [kernel-modules, drivers, hardware]
status: general
source: Linux man-pages project lsmod | https://man7.org/linux/man-pages/man8/lsmod.8.html | general | 2026-12-01
---
## Module en device vergelijken

Een driverprobleem kan komen door ontbrekende of incompatibele kernelmodules, firmware of hardwaredetectie. Inventariseer geladen modules en controleer details voor de module die bij het device hoort.

```bash safe
lsmod
modinfo modulenaam
journalctl -k -b --no-pager
```

Vergelijk moduleversie en kernel met de distributieondersteuning. Een module kan door een ander onderdeel in gebruik zijn. Laad of verwijder modules niet op een productiehost zonder afhankelijkheden en onderhoudsplan.

Bewaar kernelmeldingen rondom device-init en controleer firmwarestatus. Wijzigingen aan secure boot, signing of third-party modules kunnen boot- en compliance-impact hebben.

---
id: linux-hardware-pci-usb-inventaris
title: PCI- en USB-hardware op Linux inventariseren
category: linux
subcategory: Hardware en kernel
description: Koppelt een herkend hardwaredevice aan vendor-id, driver en kernelmeldingen.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, lspci, lsusb]
tags: [hardware, pci, usb]
status: general
source: pciutils lspci manual | https://man7.org/linux/man-pages/man8/lspci.8.html | general | 2026-12-01
---
## Devicegegevens verzamelen

Wanneer een netwerkadapter, controller of USB-apparaat ontbreekt, leg eerst vast of de kernel de hardware ziet. `lspci` toont PCI-apparaten; `lsusb` toont USB-apparaten.

```bash safe
lspci -nnk
lsusb
journalctl -k -b --no-pager
```

Koppel vendor- en device-ID aan de driverinformatie en kernelmeldingen. Een zichtbaar device betekent niet dat de driver goed werkt; controleer ook firmware, binding en device status.

Deel hardware-ID's binnen het supportteam. Installeer geen willekeurige out-of-tree driver zonder broncontrole, compatibiliteitsbewijs en rollbackplan.

---
id: linux-kernel-boot-parameters-inventaris
title: Effectieve Linux-kernelparameters na boot bekijken
category: linux
subcategory: Hardware en kernel
description: Legt vast welke commandline-parameters de actieve kernel meekreeg.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, kernel, procfs]
tags: [boot, kernel-parameters, troubleshooting]
status: general
source: Linux kernel parameters documentation | https://docs.kernel.org/admin-guide/kernel-parameters.html | general | 2026-12-01
---
## Bootcommandline uitlezen

Kernelparameters kunnen gedrag van drivers, geheugen, logging en mitigaties beïnvloeden. Bekijk de commandline van de actieve boot voordat je een instelling in GRUB of een bootloader aanpast.

```bash safe
cat /proc/cmdline
```

Vergelijk de waarden met de goedgekeurde baseline en bootloaderconfiguratie. Een parameter kan door een hypervisor of image-build zijn toegevoegd. Bewaar de originele commandline in het incident- of changebewijs.

Wijzig bootparameters alleen met herstelconsole en een bekende vorige entry. Test een nieuwe parameter één voor één en controleer daarna kernelmeldingen en workloadgedrag. Verwijder geen beveiligingsmitigaties zonder formele risicoacceptatie.

---
id: linux-boot-journal-previous-boot
title: Vorige Linux-boot analyseren na onverwachte herstart
category: linux
subcategory: Bootdiagnose
description: Verzamelt vorige-boot kernel- en servicelogging als journald deze gegevens persistent bewaart.
kind: troubleshooting
platform: Linux met systemd
difficulty: gemiddeld
tech: [Linux, journalctl, boot]
tags: [reboot, boot, logs]
status: general
source: journalctl manual boot selection | https://www.freedesktop.org/software/systemd/man/latest/journalctl.html | general | 2026-12-01
---
## Vorige boot ophalen

Na een onverwachte reboot kunnen logs van de vorige boot helpen bij kernelpanic, OOM, watchdog of power-lossanalyse. Eerst controleer je welke boots beschikbaar zijn.

```bash safe admin
journalctl --list-boots
journalctl -b -1 -p warning --no-pager
journalctl -k -b -1 --no-pager
```

Als de vorige boot ontbreekt, kan journald vluchtig zijn, retentie zijn verlopen of de host abrupt stroom zijn kwijtgeraakt. Raadpleeg dan centrale logs, hypervisor- of BMC-events en storage monitoring.

Een ontbrekende afsluitmelding bewijst geen specifieke oorzaak. Leg tijdzone, uptime en externe platformevents naast elkaar en behoud relevante logs voordat ze roteren.

---
id: linux-systemd-watchdog-status
title: Watchdog-herstarts onderscheiden van handmatige reboot
category: linux
subcategory: Bootdiagnose
description: Vergelijkt journal, uptime en hardware- of virtualisatie-events bij herhaalde onverwachte herstarts.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, watchdog, systemd]
tags: [watchdog, reboot, availability]
status: general
source: systemd watchdog documentation | https://www.freedesktop.org/software/systemd/man/latest/systemd-system.conf.html | general | 2026-12-01
---
## Herstartbron correleren

Een watchdog kan een host herstarten wanneer het systeem niet meer tijdig reageert. Ook hypervisor reset, stroomonderbreking of beheeractie kunnen hetzelfde symptoom geven.

Vergelijk boot-ID en uptime met kerneljournal, watchdogservice, BMC/hypervisor-events en wijzigingsregistratie. Controleer of watchdoghardware of virtuele watchdog actief is en welke timeout is geconfigureerd.

Verander geen watchdogtimeout als eerste stap; dat kan detectie vertragen of een herstartlus veroorzaken. Verzamel bewijs van meerdere herstarts en escaleren naar platformbeheer met tijdstempels in UTC.

---
id: linux-rsyslog-config-test
title: Rsyslog-configuratie valideren vóór herstart
category: linux
subcategory: Logging
description: Controleert configuratiesyntax om verlies van logforwarding na een wijziging te voorkomen.
kind: procedure
platform: Linux met rsyslog
difficulty: gemiddeld
tech: [rsyslog, Linux]
tags: [rsyslog, config, logging]
status: general
source: rsyslog configuration documentation | https://www.rsyslog.com/doc/configuration/index.html | general | 2026-12-01
---
## Syntax vooraf controleren

Een fout in forwarding- of filterconfiguratie kan lokale of centrale logging onderbreken. Maak een back-up en gebruik de configuratiecheck van de geïnstalleerde rsyslog-versie voordat de daemon wordt herstart.

```bash safe admin
sudo rsyslogd -N1
```

Controleer ook includevolgorde, modulebelasting, TLS-certificaten en schrijfpermissies. Een syntaxcheck bewijst niet dat de remote collector bereikbaar is.

Voer de wijziging uit in een change window. Herstart of reload daarna volgens distributieprocedure en stuur een herkenbare testmelding. Bevestig ontvangst op de collector en behoud lokale buffering of fallback volgens het loggingbeleid.

---
id: linux-ssh-client-config-effective
title: Effectieve OpenSSH-clientconfiguratie met ssh -G bekijken
category: linux
subcategory: SSH-beheer
description: Toont samengevoegde Host-, Include- en standaardwaarden voor een SSH-bestemming.
kind: command
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, SSH]
tags: [ssh-config, include, diagnose]
status: general
source: OpenSSH ssh manual | https://man.openbsd.org/ssh | general | 2026-12-01
---
## Configuratie samenvouwen

SSH leest commandline-opties, gebruikersconfiguratie, systeemconfiguratie en matching `Host`/`Match`-blokken. De eerste ingestelde waarde voor veel opties is bepalend, dus de volgorde kan verrassend zijn.

```bash safe
ssh -G server.example
```

Filter de uitvoer op `hostname`, `user`, `port`, `identityfile`, `proxyjump` en `forwardagent`. Behandel de lijst als mogelijk gevoelige inventarisatie en deel alleen relevante regels.

Een correcte effectieve clientconfiguratie lost server-side `sshd_config`, ACL of firewallproblemen niet op. Test na een wijziging de doelhost en controleer dat een wildcard `Host *`-blok geen specifiekere waarde eerder vastlegt.

---
id: linux-bash-trap-cleanup
title: Bash-trap gebruiken voor gecontroleerde scriptopruiming
category: linux
subcategory: Scripting
description: Ruimt een door het script aangemaakte tijdelijke map op bij normale afsluiting of signalen.
kind: script
platform: Linux en Bash
difficulty: gemiddeld
tech: [Bash, Linux]
tags: [trap, cleanup, tempfiles]
status: general
source: GNU Bash manual signals | https://www.gnu.org/software/bash/manual/html_node/Signals.html | general | 2026-12-01
---
## Opruimactie beperken

Een `trap` kan tijdelijke resources opruimen wanneer een script normaal eindigt of een afvangbaar signaal ontvangt. Bewaar het pad dat het script zelf heeft aangemaakt en valideer dat pad vóór opruiming.

```bash safe
tmpdir=$(mktemp -d)
cleanup() { rm -rf -- "$tmpdir"; }
trap cleanup EXIT
```

Gebruik dit patroon alleen wanneer `tmpdir` gegarandeerd de aangemaakte tijdelijke directory bevat en het script geen variabele later hergebruikt. Een fout pad kan destructief zijn. Voor echte scripts voeg je foutafhandeling toe en test je lege variabelen, signaalonderbreking en mislukte opdrachten.

Een trap vervangt geen back-up of transactie. Log de cleanup-status en voorkom dat opruimen de oorspronkelijke exitcode verbergt.

---
id: linux-network-interface-carrier-state
title: Link carrier en interfaceadministratieve status onderscheiden
category: linux
subcategory: Netwerkdiagnose
description: Maakt onderscheid tussen een interface die administratief down staat en een fysieke link zonder carrier.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, iproute2, ethtool]
tags: [carrier, interface, ethernet]
status: general
source: iproute2 ip-link manual | https://man7.org/linux/man-pages/man8/ip-link.8.html | general | 2026-12-01
---
## Linkstatus beoordelen

Een interface kan administratief `DOWN` zijn of administratief up maar geen fysieke carrier hebben. Die situaties wijzen naar verschillende lagen: hostconfiguratie versus kabel, switchpoort, transceiver of peer.

```bash safe
ip link show
cat /sys/class/net/eth0/carrier
```

Vervang `eth0` door de juiste interface. `carrier` kan ontbreken of een andere betekenis hebben voor virtuele interfaces. Gebruik `ethtool` indien ondersteund en vergelijk met switch- of hypervisorstatus.

Breng de link niet zomaar omhoog als een beheerplatform de interface hoort te besturen. Een handmatige wijziging kan botsen met NetworkManager, bond, bridge of clusterconfiguratie.

---
id: linux-bonding-link-monitor
title: Linux network bonding-status onderzoeken bij redundantieproblemen
category: linux
subcategory: Netwerkbeheer
description: Controleert actieve slave-interface en failoverstatus voordat redundantie als gezond wordt beschouwd.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, bonding, networking]
tags: [bonding, failover, network]
status: general
source: Linux kernel bonding documentation | https://docs.kernel.org/networking/bonding.html | general | 2026-12-01
---
## Bondingstatus verzamelen

Een bond-interface kan online lijken terwijl slechts één slave werkt. Controleer mode, actieve slave, linkstatus en counters en vergelijk die met switchconfiguratie.

```bash safe
cat /proc/net/bonding/bond0
ip -s link show bond0
```

De juiste mode en monitoring hangen af van de switch en netwerkarchitectuur. Een mismatch kan packet loss, MAC-flapping of ontbrekende failover veroorzaken. Wijzig geen bonding-mode op afstand zonder consoletoegang.

Test failover alleen in een goedgekeurd venster met een expliciete meet- en rollbackprocedure. Controleer daarna verkeer over beide paden en bevestig dat de switch de verwachte LACP- of active-backupstatus ziet.

---
id: linux-disk-smart-long-short-tests
title: SMART-testresultaten interpreteren naast storage-alerts
category: linux
subcategory: Opslagdiagnose
description: Combineert zelftestresultaten en kernelmeldingen zonder een geslaagde test als garantie te zien.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, smartmontools, SMART]
tags: [smart, disk, storage]
status: general
source: smartmontools documentation | https://www.smartmontools.org/wiki/Documentation | general | 2026-12-01
---
## Resultaten combineren

SMART-status is één bron voor diskgezondheid, geen volledige garantie dat een device betrouwbaar is. Bekijk de laatste zelftest, relevante attributen, controllerlogs en kernelmeldingen samen.

```bash safe admin
sudo smartctl -a /dev/sdX
sudo smartctl -l selftest /dev/sdX
```

Vervang het device door de juiste schijf en houd rekening met RAID-controllers, NVMe en virtuele disks die informatie anders presenteren. Start geen uitgebreide test op een productievolume zonder impact en onderhoudsvenster te beoordelen.

Bij errors of groeiende mediafouten: prioriteer back-upstatus en vervangingsprocedure boven herhaald testen. Leg serienummer en bay vast voordat een disk wordt gewisseld.

---
id: linux-nfs-mount-stale-file-handle
title: NFS-stale file handle veilig diagnosticeren
category: linux
subcategory: Opslagdiagnose
description: Onderscheidt een verouderde NFS-referentie van algemene server- of netwerkuitval.
kind: troubleshooting
platform: Linux met NFS
difficulty: gevorderd
tech: [Linux, NFS, mount]
tags: [nfs, stale, storage]
status: general
source: Linux kernel NFS documentation | https://docs.kernel.org/filesystems/nfs/index.html | general | 2026-12-01
---
## Mount en export vergelijken

Een `Stale file handle` kan optreden wanneer een server-side bestandssysteem of export is gewijzigd terwijl de client nog een oude handle gebruikt. Controleer mountstatus, serverbereikbaarheid en recente wijzigingen aan de export.

```bash safe admin
findmnt -t nfs,nfs4
nfsstat -m
journalctl -k -b --no-pager
```

Vergelijk clientmountopties met de serverexport en kijk of andere clients hetzelfde probleem hebben. Forceer geen unmount van een mount met actieve gebruikers zonder applicatie-impact te beoordelen.

Herstel kan een gecontroleerde remount of applicatiereconnect vereisen. Stem dit af met storagebeheer en bevestig dat open bestanden en writes veilig zijn voordat de mount wordt losgekoppeld.

---
id: linux-container-image-platform-architecture
title: Containerimage-architectuur controleren vóór deployment
category: linux
subcategory: Containerbeheer
description: Voorkomt mismatch tussen image-architectuur, hostplatform en benodigde binaries.
kind: procedure
platform: Linux containers
difficulty: beginner
tech: [Docker, OCI, Linux]
tags: [container, architecture, deployment]
status: general
source: OCI image specification platform | https://github.com/opencontainers/image-spec/blob/main/image-index.md | general | 2026-12-01
---
## Platform matchen

Een image kan meerdere platformvarianten bevatten of uitsluitend voor één architectuur zijn gebouwd. Controleer image-manifest, hostarchitectuur en runtimekeuze voordat je een deployment uitrolt.

```bash safe
uname -m
docker image inspect --format '{{.Os}}/{{.Architecture}}' image:tag
```

Een emulator of cross-platform build kan een afwijkende image laten starten maar trager of met incompatibele native libraries werken. Controleer ook base image, libc en application dependencies.

Pin images volgens releasebeleid en leg digest vast voor reproduceerbaarheid. Test de exacte image op de doelarchitectuur en controleer startup logs voordat verkeer wordt omgeleid.

---
id: linux-container-readonly-rootfs
title: Read-only root filesystem voor een container beoordelen
category: linux
subcategory: Containerbeveiliging
description: Beperkt persistente wijzigingen in een container en identificeert tijdelijke paden die write access nodig hebben.
kind: concept
platform: Linux containers
difficulty: gevorderd
tech: [Docker, OCI, Linux]
tags: [readonly, container, hardening]
status: general
source: Docker run reference read-only | https://docs.docker.com/reference/cli/docker/container/run/ | general | 2026-12-01
---
## Write paths inventariseren

Een read-only root filesystem verkleint de ruimte waarin een gecompromitteerd proces persistente wijzigingen kan achterlaten. De applicatie kan daarnaast tijdelijke paden nodig hebben voor cache, sockets of PID-files.

Inventariseer write paths en koppel die gericht aan tijdelijke volumes met beperkte omvang en rechten. Test startup, health checks, logoutput en upgrades met read-only rootfs in een testomgeving.

Een writable volume blijft een risicooppervlak; mount alleen noodzakelijke paden en scheid secrets van tijdelijke data. Controleer container-runtimeopties en orchestratorbeleid voordat je de instelling uitrolt.

---
id: linux-cpu-info-virtualization-flags
title: CPU-featureflags en virtualisatieondersteuning inventariseren
category: linux
subcategory: Hardware en kernel
description: Controleert zichtbare CPU-capabilities zonder verborgen host- of hypervisorinstellingen af te leiden.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, CPU, virtualization]
tags: [cpu, virtualization, flags]
status: general
source: Linux man-pages project lscpu | https://man7.org/linux/man-pages/man1/lscpu.1.html | general | 2026-12-01
---
## CPU-capabilities bekijken

`lscpu` toont architectuur, cores, sockets en flags die de kernel aan de host of VM presenteert. In een VM kan de hypervisor features verbergen of emuleren.

```bash safe
lscpu
grep -m1 '^flags' /proc/cpuinfo
```

Vergelijk de zichtbare flags met de workloadvereisten en platformpolicy. Een ontbrekende virtualisatieflag kan door BIOS, hypervisor settings of nested virtualization komen; verander firmware of clustercompatibiliteit niet zonder beheerafstemming.

Inventariseer ook kernel- en hypervisorgegevens. Gebruik deze output als diagnose en niet als volledige compatibiliteitsgoedkeuring.

---
id: linux-udev-device-rule-debug
title: Udev-regels en device-events onderzoeken
category: linux
subcategory: Hardware en kernel
description: Helpt een ontbrekende symlink of devicepermissie koppelen aan udev-regels en kernel-events.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, udev]
tags: [udev, devices, rules]
status: general
source: systemd udev documentation | https://www.freedesktop.org/software/systemd/man/latest/udev.html | general | 2026-12-01
---
## Regel en event vinden

Udev verwerkt device-events en past regels toe voor namen, symlinks en permissies. Wanneer een verwachte device-link ontbreekt, leg eerst het kerneldevice vast en controleer bestaande regels.

```bash safe admin
udevadm info --query=all --name=/dev/sdX
udevadm control --help
```

Gebruik het juiste device en wees voorzichtig met debug-opties die events opnieuw kunnen triggeren. Vergelijk eigenschappen met de matching rules en check journal/kernelmeldingen.

Voeg geen brede wildcardregel toe die permissies voor andere devices verruimt. Test een gerichte regel in een niet-productieomgeving en herlaad udev alleen volgens lokale procedure.

---
id: linux-systemd-unit-user-security
title: systemd-servicegebruiker en privilegegrenzen beoordelen
category: linux
subcategory: Beveiliging
description: Controleert onder welke account een unit draait en welke capabilities of writable paden beschikbaar zijn.
kind: reference
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd, Linux, security]
tags: [least-privilege, service-user, capabilities]
status: general
source: systemd.exec manual User and CapabilityBoundingSet | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | general | 2026-12-01
---
## Privilegeoppervlak inventariseren

Bekijk de unitgebruiker, groep, capabilities, writable directories en filesystembescherming. Een daemon die niet als root hoeft te draaien, hoort een dedicated serviceaccount te gebruiken.

```bash safe admin
systemctl show voorbeeld.service --property=User,Group,SupplementaryGroups,CapabilityBoundingSet,NoNewPrivileges
```

Controleer ook drop-ins, socket activation en bestanden die de service moet lezen of schrijven. Een te strakke sandbox kan een update of runtimepad breken; test functionaliteit en logs.

Wijzig privileges volgens de baseline en changeprocedure. Geef niet zonder noodzaak brede capabilities of rootrechten; documenteer uitzonderingen en eigenaar.

---
id: linux-firewall-conntrack-capacity
title: Conntrack-tabeldruk onderzoeken bij verbindingsuitval
category: linux
subcategory: Netwerkdiagnose
description: Controleert de actuele connection tracking bezetting bij firewall- of NAT-problemen.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, netfilter, conntrack]
tags: [conntrack, nat, firewall]
status: general
source: Linux kernel netfilter documentation | https://docs.kernel.org/networking/netfilter-sysctl.html | general | 2026-12-01
---
## Bezetting en events meten

Bij NAT of stateful firewall kan uitval samenhangen met een volle connection-tracking tabel. Controleer actuele entrytelling, maximum en kernelmeldingen voordat parameters worden verhoogd.

```bash safe admin
cat /proc/sys/net/netfilter/nf_conntrack_count
cat /proc/sys/net/netfilter/nf_conntrack_max
journalctl -k -b --grep=conntrack --no-pager
```

Beschikbare paden en tooling hangen af van kernelmodules en firewallstack. Correleer pieken met connection rate, NAT, idle timeouts en applicatiegedrag.

Een hoger maximum kost geheugen en kan een aanval of leak maskeren. Wijzig alleen na capaciteitsmeting en afstemming met netwerkbeheer; monitor daarna entrytelling en drops.

---
id: linux-service-healthcheck-systemd
title: Systemd-servicehealth beoordelen naast actieve status
category: linux
subcategory: Systeembeheer
description: Combineert unitstatus, exitcode, logs en applicatiecontrole om een dienst echt gezond te noemen.
kind: procedure
platform: Linux met systemd
difficulty: beginner
tech: [systemd, Linux, monitoring]
tags: [healthcheck, status, service]
status: general
source: systemctl manual | https://www.freedesktop.org/software/systemd/man/latest/systemctl.html | general | 2026-12-01
---
## Meerdere signalen combineren

`active (running)` betekent dat systemd een proces als actief ziet, niet dat de applicatie verzoeken goed verwerkt. Controleer status, laatste exit, restartcount, logs en een service-specifieke health check.

```bash safe
systemctl status voorbeeld.service
systemctl show voorbeeld.service --property=ActiveState,SubState,Result,NRestarts
journalctl -u voorbeeld.service --since '-15 min' --no-pager
```

Voer health checks uit volgens applicatiedocumentatie en beperk testverkeer. Een restart kan een probleem tijdelijk maskeren; verzamel eerst bewijs en volg de herstelprocedure.

Sluit een incident pas nadat de gebruiker of monitoring de gewenste functionaliteit bevestigt en de fout niet direct terugkomt.

---
id: linux-package-service-unit-owner
title: Service-unit koppelen aan pakket en lokale overrides
category: linux
subcategory: Pakketbeheer
description: Bepaalt of een unit vendor-managed, lokaal gemaakt of door een override aangepast is.
kind: command
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, package management]
tags: [unit-file, package-owner, overrides]
status: general
source: systemctl manual cat | https://www.freedesktop.org/software/systemd/man/latest/systemctl.html | general | 2026-12-01
---
## Herkomst van unit bepalen

Een servicebestand kan door een pakket zijn geïnstalleerd of lokaal zijn toegevoegd. Die herkomst bepaalt hoe updates en configuratiebeheer de unit aanpassen.

```bash safe
systemctl show voorbeeld.service --property=FragmentPath,DropInPaths
systemctl cat voorbeeld.service
```

Gebruik de pakketbeheerder om de eigenaar van het fragmentpad te achterhalen. Controleer ook configuration management en symlinks onder `/etc/systemd/system`. Een lokale override kan vendorinstellingen overschrijven zonder het originele bestand te wijzigen.

Voer updates of verwijderingen uit via de verantwoordelijke beheerlaag. Documenteer lokale overrides zodat een package update geen verrassend gedrag geeft.

---
id: linux-disk-uuid-mount-mapping
title: Blockdevice, filesystem-UUID en mountpoint aan elkaar koppelen
category: linux
subcategory: Opslagbeheer
description: Legt de relatie vast tussen kerneldevice, UUID, filesystemtype en gebruikte mount.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, blkid, findmnt]
tags: [uuid, block-device, mounts]
status: general
source: util-linux blkid manual | https://man7.org/linux/man-pages/man8/blkid.8.html | general | 2026-12-01
---
## Devicepad herleiden

Deviceletters zoals `/dev/sda` kunnen na reboot of hardwarewijziging anders worden toegewezen. Leg daarom filesystem-UUID, type en mountpoint vast voordat je een opslagwijziging uitvoert.

```bash safe admin
lsblk -f
sudo blkid
findmnt -o SOURCE,TARGET,FSTYPE,OPTIONS
```

Een ongeformatteerd of beschadigd device kan geen UUID tonen. Wijzig `/etc/fstab` niet op basis van alleen een deviceletter. Vergelijk ook SAN- of hypervisoridentiteit en WWN wanneer van toepassing.

Bij meerdere devices met gekloonde UUID's kan resolvergedrag ambigu zijn. Laat opslagbeheer de identiteit controleren voordat mountconfiguratie wordt aangepast.

---
id: linux-internet-proxy-environment
title: Proxyvariabelen van shell, sudo en systemd vergelijken
category: linux
subcategory: Netwerkbeheer
description: Spoort afwijkende HTTP(S)-proxyconfiguratie op tussen interactieve opdrachten en beheerde services.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, proxy, environment]
tags: [proxy, environment, networking]
status: general
source: systemd.exec environment documentation | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | general | 2026-12-01
---
## Proxybron vaststellen

Een `curl`-opdracht kan in een interactieve shell werken maar falen in sudo of systemd doordat `HTTP_PROXY`, `HTTPS_PROXY` of `NO_PROXY` verschilt. Vergelijk alleen de namen en veilige endpointgegevens; proxy-URL's kunnen credentials bevatten.

Controleer shellprofiel, sudo-beleid, unitinstellingen en applicatieconfiguratie. Behandel hoofdletter- en kleinelettervarianten bewust en gebruik de proxyconfiguratie die het platformbeleid voorschrijft.

Test naar een goedgekeurde bestemming en controleer zowel proxylogs als applicatielogs. Deel geen proxy credentials in tickets. Wijzig `NO_PROXY` gericht zodat interne endpoints niet onbedoeld via een externe proxy gaan.

---
id: linux-syslog-severity-prioriteit
title: Syslog-facility en severity bij logfiltering interpreteren
category: linux
subcategory: Logging
description: Voorkomt dat relevante gebeurtenissen verloren gaan door een onjuist facility- of severityfilter.
kind: reference
platform: Linux
difficulty: gemiddeld
tech: [syslog, Linux, rsyslog]
tags: [severity, facility, filtering]
status: general
source: rsyslog documentation properties | https://www.rsyslog.com/doc/configuration/properties.html | general | 2026-12-01
---
## Filtercriteria begrijpen

Syslog-berichten bevatten onder meer facility en severity. Een filter dat alleen één niveau doorlaat kan ook ernstigere meldingen meenemen of juist events uitsluiten, afhankelijk van de gebruikte operator.

Bekijk de filterregel, voorbeeldberichten en bestemming. Test met representatieve severities in een gecontroleerde omgeving en verifieer end-to-end dat de collector de berichten ontvangt.

Verlaag severity niet om dashboards rustiger te maken zonder incidentimpact te beoordelen. Logs kunnen nodig zijn voor security, audit of compliance. Documenteer wijzigingen in filtering en bewaartermijn.

---
id: linux-ssh-keepalive-timeout-diagnose
title: SSH-sessie-timeouts onderscheiden van netwerkonderbreking
category: linux
subcategory: SSH-beheer
description: Vergelijkt client- en serverkeepalive-instellingen met netwerk-idle-timeouts.
kind: troubleshooting
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, Linux, TCP]
tags: [ssh, timeout, keepalive]
status: general
source: OpenSSH ssh_config manual ServerAliveInterval | https://man.openbsd.org/ssh_config | general | 2026-12-01
---
## Timeoutbron lokaliseren

Een SSH-sessie kan sluiten door client/serverkeepalivebeleid, NAT-timeout, VPN-onderbreking of een hostprobleem. Noteer of alleen idle sessies sluiten of ook actieve overdracht.

Bekijk clientinstellingen zoals `ServerAliveInterval` en `ServerAliveCountMax`, server-side `ClientAlive*` en netwerkapparatuur. Verhoog intervallen niet globaal zonder security- en capaciteitseffect te bespreken.

Test op één beheerde host met korte, gedocumenteerde instellingen en controleer logs aan beide kanten. Houd rekening met bastion- en VPN-timeouts die de SSH-configuratie overrulen. Gebruik `tmux` alleen als sessiebehoud is toegestaan; het voorkomt geen netwerkfout en vervangt geen jobbeheer.

---
id: linux-process-start-time-ps
title: Processtarttijd en commandoregel vastleggen bij incidentonderzoek
category: linux
subcategory: Procesdiagnose
description: Helpt bepalen of een service recent is herstart en welke opdrachtregel de huidige PID gebruikt.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, ps, procfs]
tags: [process, start-time, incident]
status: general
source: Linux man-pages project ps | https://man7.org/linux/man-pages/man1/ps.1.html | general | 2026-12-01
---
## PID-context vastleggen

PID's worden hergebruikt, dus noteer procesnaam, gebruiker, starttijd en commandoregel samen. Dit helpt een incident correleren met logs en voorkomt dat een later proces ten onrechte wordt behandeld als het oorspronkelijke.

```bash safe
ps -p 1234 -o pid,ppid,user,lstart,etime,stat,args
```

Commandoregelargumenten kunnen secrets of persoonsgegevens bevatten. Filter of redigeer die vóór delen. Vergelijk bij systemd-diensten ook `MainPID` en cgroup zodat child-processen niet worden gemist.

Gebruik deze gegevens als momentopname; na herstart kan de PID veranderen. Leg tijdstip en timezone vast bij het incident.

---
id: linux-kernel-taint-waarde
title: Kerneltaintstatus vastleggen bij driver- of kernelincident
category: linux
subcategory: Hardware en kernel
description: Noteert of de kernel third-party modules of bepaalde foutcondities heeft geregistreerd.
kind: command
platform: Linux
difficulty: gevorderd
tech: [Linux, kernel, modules]
tags: [taint, kernel, support]
status: general
source: Linux kernel tainted kernels documentation | https://docs.kernel.org/admin-guide/tainted-kernels.html | general | 2026-12-01
---
## Taintinformatie bewaren

De kerneltaintstatus is een bitveld dat bepaalde gebeurtenissen of modules kan registreren. Leveranciersupport kan hiernaar vragen bij een kernelpanic of driverprobleem.

```bash safe
cat /proc/sys/kernel/tainted
dmesg | head -n 40
```

Een taintwaarde is geen diagnose op zichzelf. Koppel die aan bootlog, geladen modules, kernelversie en reproduceerstappen. Sommige waarden blijven na een gebeurtenis staan tot reboot.

Verwijder een module of herstart niet alleen om de status te wissen voordat support de gegevens heeft ontvangen. Volg de distributie- of hardwareleveranciersprocedure.

---
id: linux-kernel-module-signature-status
title: Kernelmodule-signingstatus controleren onder Secure Boot
category: linux
subcategory: Hardware en kernel
description: Onderzoekt waarom een module door kernel- of Secure Boot-beleid niet wordt geladen.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, Secure Boot, kernel modules]
tags: [module-signing, secureboot, driver]
status: general
source: Linux kernel module signing documentation | https://docs.kernel.org/admin-guide/module-signing.html | general | 2026-12-01
---
## Laadfout onderzoeken

Een module kan worden geweigerd als signature, trust store of Secure Boot-beleid niet overeenkomt. Controleer de exacte `modprobe`-fout en kerneljournal.

```bash safe admin
modinfo modulenaam
journalctl -k -b --no-pager | grep -iE 'signature|verification|module'
mokutil --sb-state
```

Toolbeschikbaarheid verschilt per distributie. Controleer moduleherkomst, kernelversie en ondertekeningsprocedure van de leverancier. Schakel Secure Boot niet uit als eerste oplossing; dat kan de beveiligingsbaseline doorbreken.

Gebruik alleen ondersteunde signing keys en leg enrollment en rotatie vast. Test na wijziging de module op een representatieve host en bewaar een herstelkernel.

---
id: linux-ssh-ciphers-algorithms-audit
title: Effectieve SSH-algoritmen vergelijken met organisatiebeleid
category: linux
subcategory: SSH-beveiliging
description: Inventariseert clientalgoritmen en serverbeleid voordat legacy-compatibiliteit wordt aangepast.
kind: reference
platform: Linux en OpenSSH
difficulty: gevorderd
tech: [OpenSSH, SSH, cryptography]
tags: [algorithms, ssh, hardening]
status: general
source: OpenSSH ssh_config manual Ciphers | https://man.openbsd.org/ssh_config | general | 2026-12-01
---
## Ondersteunde algoritmen

OpenSSH-versies en organisatiebaselines kunnen verschillende algoritmen toestaan. Controleer de effectieve clientconfiguratie en serverpolicy voordat je een compatibiliteitsuitzondering toevoegt.

```bash safe
ssh -Q cipher
ssh -Q kex
```

De beschikbare lijst toont wat de client kent, niet noodzakelijk wat door het serverbeleid of de remote endpoint wordt aangeboden. Gebruik verbose handshake-uitvoer en serverlogs om de mismatch te bepalen.

Voeg legacy-algoritmen niet globaal toe. Als een tijdelijke uitzondering noodzakelijk is, beperk die tot één host, leg eigenaar en einddatum vast en plan upgrade van de oude endpoint.

---
id: linux-nftables-ruleset-listen
title: Actieve nftables-ruleset uitlezen zonder regels te wijzigen
category: linux
subcategory: Firewallbeheer
description: Bewaart de effectieve ruleset voor analyse van filtering, NAT en chain-prioriteit.
kind: command
platform: Linux met nftables
difficulty: gevorderd
tech: [Linux, nftables, firewall]
tags: [nftables, ruleset, audit]
status: general
source: nftables manual | https://netfilter.org/projects/nftables/manpage.html | general | 2026-12-01
---
## Ruleset dump

Gebruik een read-only listing om tabellen, chains, hooks, policies en counters te inventariseren voordat je firewallregels aanpast.

```bash safe admin
sudo nft list ruleset
```

Filter de uitvoer zorgvuldig voordat je die deelt; adressen en interne dienstnamen kunnen gevoelig zijn. Kijk naar de hook en priority om te begrijpen in welke volgorde chains verkeer verwerken.

Een dump kan afkomstig zijn van firewalld, container tooling of configuration management. Bewerk de gegenereerde regels niet rechtstreeks zonder te weten welke tool ze beheert. Leg de huidige ruleset vast voor rollback volgens het changeproces.

---
id: linux-firewall-packet-drop-trace
title: Firewall-drop via counters en logs lokaliseren
category: linux
subcategory: Firewallbeheer
description: Gebruikt counters, backend en gecontroleerde tests om te bepalen waar een pakket wordt gefilterd.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, nftables, firewalld]
tags: [firewall, drops, networking]
status: general
source: nftables manual counters | https://netfilter.org/projects/nftables/manpage.html | general | 2026-12-01
---
## Filterlaag vinden

Een verbindingstimeout kan door hostfirewall, cloud security group, netwerkfirewall of route komen. Inventariseer eerst de actieve backend en bestaande counters; een host kan firewalld bovenop nftables beheren.

Test met bekende bron, bestemming, protocol en tijdstip. Vergelijk counters vóór en na een goedgekeurde poging en controleer kernel- of firewalllogs. Een niet-verhogende counter bewijst niet altijd dat de host niets filtert: regels kunnen logging/counters missen.

Voeg geen brede acceptregel toe om de diagnose te versnellen. Als een tijdelijke regel noodzakelijk is, beperk bron, doel, poort en geldigheidsduur en verwijder die na de test.

---
id: linux-disk-reservation-ext4
title: Ext4-gereserveerde blokken en beschikbare ruimte beoordelen
category: linux
subcategory: Opslagbeheer
description: Verklaart verschil tussen vrije ruimte voor root en ruimte die een gewone gebruiker kan benutten.
kind: concept
platform: Linux met ext4
difficulty: gemiddeld
tech: [Linux, ext4, tune2fs]
tags: [ext4, reserved-blocks, capacity]
status: general
source: e2fsprogs tune2fs manual | https://man7.org/linux/man-pages/man8/tune2fs.8.html | general | 2026-12-01
---
## Reserved blocks begrijpen

Ext4 kan een deel van de blokken reserveren voor bevoorrechte processen. Daardoor kan een niet-rootproces geen ruimte meer krijgen terwijl `df` nog een kleine hoeveelheid beschikbaar laat zien.

```bash safe admin
sudo tune2fs -l /dev/DEVICE
df -hT /mountpoint
```

Controleer device en filesystemtype zorgvuldig voordat je informatie opvraagt. Gebruik geen wijzigende `tune2fs`-opties als snelle oplossing; een lagere reservering heeft gevolgen voor herstel en root-processen.

Beoordeel mount, workload en filesystemdoel. Voor een grote data-partitie kan een andere reservering passen dan voor root, maar dat vraagt capaciteits- en herstelbeleid. Leg besluit en originele waarde vast.

---
id: linux-filesystem-label-uuid-duplicate
title: Dubbele filesystem-UUID na diskclone opsporen
category: linux
subcategory: Opslagbeheer
description: Voorkomt dat een gekloonde disk via UUID ambigu of onvoorspelbaar wordt aangekoppeld.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, blkid, filesystems]
tags: [uuid, disk-clone, mounts]
status: general
source: util-linux blkid manual | https://man7.org/linux/man-pages/man8/blkid.8.html | general | 2026-12-01
---
## Identiteit dubbel controleren

Een block-level clone kan dezelfde filesystem-UUID als de bron behouden. Als beide disks zichtbaar zijn, kan een UUID-gebaseerde mount naar de verkeerde schijf verwijzen.

```bash safe admin
lsblk -f
sudo blkid
```

Vergelijk serienummer, WWN, devicepad en mountstatus met de change. Verander een UUID alleen op de juiste, niet-actieve filesystemkopie en volgens filesystemdocumentatie. Een fout device kan leiden tot onherstelbaar dataverlies.

Na correctie werk je fstab of automountconfiguratie bij en valideer je de mount in een gecontroleerde omgeving. Behoud een kopie van de oude mapping tot restore en applicatiechecks slagen.

---
id: linux-process-cpu-affinity-inspect
title: CPU-affinity van een Linux-proces inspecteren
category: linux
subcategory: Prestatieanalyse
description: Controleert welke CPU's een proces mag gebruiken wanneer schedulingsgedrag afwijkt.
kind: command
platform: Linux
difficulty: gevorderd
tech: [Linux, taskset, scheduler]
tags: [cpu-affinity, performance, process]
status: general
source: Linux man-pages project taskset | https://man7.org/linux/man-pages/man1/taskset.1.html | general | 2026-12-01
---
## Affinity uitlezen

Een proces kan door affinity, cpuset of een containerpolicy tot een subset van CPU's beperkt zijn. Inspecteer de toegestane lijst voordat je lage throughput aan CPU-tekort toeschrijft.

```bash safe
taskset -cp 1234
grep Cpus_allowed_list /proc/1234/status
```

Vervang PID door het juiste proces. Vergelijk ook cgroup `cpuset.cpus.effective` en systemd `AllowedCPUs`. Affinity kan bewust zijn ingesteld voor latency of NUMA-lokalisatie.

Pas de affinity niet zonder benchmark aan. Een proces op alle CPU's zetten kan de cache- en NUMA-prestaties verslechteren. Meet met representatieve workload en overleg met platformbeheer.

---
id: linux-sysctl-runtime-persistent
title: Runtime en persistente sysctl-waarden vergelijken
category: linux
subcategory: Kernelbeheer
description: Maakt onderscheid tussen een actuele kernelwaarde en de configuratie die na reboot opnieuw wordt toegepast.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, sysctl]
tags: [sysctl, runtime, configuration]
status: general
source: procps sysctl manual | https://man7.org/linux/man-pages/man8/sysctl.8.html | general | 2026-12-01
---
## Bron van waarde vaststellen

Een runtime sysctl kan verschillen van bestanden in `/etc/sysctl.d`, `/usr/lib/sysctl.d` of een service die later opnieuw instelt. Bekijk de actuele kernelwaarde en zoek alle configuratiebronnen.

```bash safe admin
sysctl net.ipv4.ip_forward
sysctl --system
```

Voer `sysctl --system` niet zomaar uit op productie: het past instellingen toe. Voor alleen inventarisatie bekijk je de bestanden en de waarde apart. Let op laadvolgorde en dubbele keys.

Wijzig de persistente configuratie via configuration management. Test impact op routing, firewall en applicatiegedrag, en documenteer rebootgedrag. Een runtimewijziging is geen vervanging voor de beheerde bron.

---
id: linux-oom-score-process-impact
title: OOM-score van processen begrijpen vóór wijziging
category: linux
subcategory: Geheugendiagnose
description: Verklaart welke processen relatief waarschijnlijk door de kernel worden beëindigd bij geheugendruk.
kind: concept
platform: Linux
difficulty: gevorderd
tech: [Linux, OOM, procfs]
tags: [oom-score, memory, process]
status: general
source: Linux kernel OOM documentation | https://docs.kernel.org/mm/oom.html | general | 2026-12-01
---
## Score als aanwijzing

De kernel gebruikt een OOM-score als één factor wanneer processen moeten worden beëindigd. De score weerspiegelt niet simpelweg welke applicatie het belangrijkst is voor de organisatie.

```bash safe
cat /proc/1234/oom_score
cat /proc/1234/oom_score_adj
```

Vervang PID door het bedoelde proces. Een aanpassing van `oom_score_adj` kan een kritieke service beschermen maar maakt andere processen kwetsbaarder. Het lost geheugentekort niet op.

Beoordeel cgrouplimieten, workload, memory pressure en herstelgedrag voordat je een score wijzigt. Gebruik platformbeleid voor system services en container workloads. Documenteer risico en rollback.

---
id: linux-shutdown-target-inhibitor
title: Geplande shutdown tegen actieve inhibitor en beheerbeleid controleren
category: linux
subcategory: Systeembeheer
description: Controleert wie een geplande poweractie uitstelt voordat beheerders force-removal uitvoeren.
kind: troubleshooting
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, shutdown, Linux]
tags: [shutdown, inhibitor, maintenance]
status: general
source: systemd-inhibit manual | https://www.freedesktop.org/software/systemd/man/latest/systemd-inhibit.html | general | 2026-12-01
---
## Inhibitor en planning bekijken

Een inhibitor kan shutdown of suspend uitstellen terwijl een sessie, update of applicatie een kritieke stap uitvoert. Bekijk de reden en eigenaar voordat je de inhibitor negeert.

```bash safe
systemd-inhibit --list
systemctl list-jobs
```

Correlleer dit met changeplanning, actieve package manager, back-up en applicatietransactie. Een geforceerde shutdown kan data beschadigen of herstel verlengen.

Als de inhibitor verouderd lijkt, contacteer de eigenaar en volg de serviceprocedure. Plan daarna een gecontroleerde shutdown en bevestig dat de host terugkomt en diensten gezond zijn.

---
id: linux-systemd-unit-dependency-mount-network
title: Network- en mountafhankelijkheden van systemd-units beoordelen
category: linux
subcategory: Systemd
description: Controleert of een service op het juiste moment na netwerk- en opslagmounts start.
kind: troubleshooting
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd, network, mounts]
tags: [network-online, mount, boot]
status: general
source: systemd.special manual | https://www.freedesktop.org/software/systemd/man/latest/systemd.special.html | general | 2026-12-01
---
## Startvoorwaarde controleren

Een service die vroeg start kan een remote mount of netwerkendpoint nog niet bereiken. Controleer de benodigde `.mount`-units, `network-online.target` en de service dependency; `network.target` betekent niet altijd dat een bruikbare verbinding beschikbaar is.

```bash safe
systemctl list-dependencies voorbeeld.service
systemctl status network-online.target
```

De juiste wait-online service hangt af van NetworkManager, systemd-networkd en distributieconfiguratie. Voeg geen dependency toe zonder bootimpact te meten: wachten op netwerk kan juist de boot vertragen.

Test koude boot en netwerkstoringsscenario. De applicatie hoort ook reconnectgedrag te hebben voor tijdelijke uitval na het starten.

---
id: linux-openvpn-unit-log-diagnose
title: OpenVPN-servicefouten via systemd en journal lokaliseren
category: linux
subcategory: VPN-beheer
description: Scheidt configuratie-, certificaat-, DNS- en transportfouten bij een OpenVPN-unit.
kind: troubleshooting
platform: Linux met OpenVPN
difficulty: gemiddeld
tech: [Linux, OpenVPN, systemd]
tags: [vpn, openvpn, logs]
status: general
source: OpenVPN manual | https://openvpn.net/community-resources/reference-manual-for-openvpn-2-6/ | general | 2026-12-01
---
## Foutcategorie bepalen

Bekijk unitstatus en logs rond één verbindingspoging. Zoek naar configuratieparsefouten, certificaatvalidatie, DNS, routepush en timeout. Redigeer clientcertificaatpaden en externe adressen voordat output wordt gedeeld.

```bash safe admin
systemctl status openvpn-client@profiel.service
journalctl -u openvpn-client@profiel.service --since '-15 min' --no-pager
```

Unitnamen verschillen per distributie en OpenVPN-pakket. Controleer daarnaast tijdsynchronisatie, routeconflict en firewallbeleid. Verlaag TLS-eisen of schakel certificaatcontrole niet uit als workaround.

Een verbonden tunnel bewijst niet dat alle routes of DNS correct zijn. Test toegestane interne bestemming en resolver volgens VPN-beleid.

---
id: linux-wireguard-peer-handshake
title: WireGuard-peerhandshake en allowed IPs controleren
category: linux
subcategory: VPN-beheer
description: Onderzoekt handshake, endpoint en routeprefixen bij een tunnel die geen verkeer draagt.
kind: troubleshooting
platform: Linux met WireGuard
difficulty: gevorderd
tech: [WireGuard, Linux, VPN]
tags: [wireguard, handshake, routing]
status: general
source: WireGuard quick start documentation | https://www.wireguard.com/quickstart/ | general | 2026-12-01
---
## Handshake en routes

Een WireGuard-interface kan bestaan zonder recente handshake of juiste route. Controleer interface, peer, endpoint, latest handshake en transfer counters met de beheerde tooling.

```bash safe admin
sudo wg show
ip route show
```

Public keys zijn niet geheim, maar endpoint, allowed IPs en routing kunnen interne topologie onthullen. Deel uitvoer alleen met bevoegde beheerders. Controleer UDP-connectiviteit, NAT en systeemtijd.

`AllowedIPs` heeft zowel route- als peerselectiegedrag. Een te brede prefix kan verkeer verkeerd sturen. Wijzig peerconfiguratie via de centrale bron en test route plus DNS apart.

---
id: linux-wireguard-key-rotation-checklist
title: WireGuard-sleutelrotatie met gecontroleerde peerwissel plannen
category: linux
subcategory: VPN-beheer
description: Biedt een rotatievolgorde zodat client- en serverconfiguratie niet tegelijk onbereikbaar raken.
kind: procedure
platform: Linux met WireGuard
difficulty: gevorderd
tech: [WireGuard, Linux, key management]
tags: [wireguard, key-rotation, vpn]
status: general
source: WireGuard quick start documentation | https://www.wireguard.com/quickstart/ | general | 2026-12-01
---
## Rotatie faseren

Plan sleutelrotatie met peerinventaris, eigenaar, configuratiebron en rollback. Genereer privésleutels op de bedoelde endpoint en deel alleen de publieke sleutel via het goedgekeurde kanaal.

Voeg de nieuwe peerconfiguratie toe of plan de overgang zodat beide zijden niet tegelijk de enige werkende sleutel verwijderen. Verifieer handshake en toegestane routes met een beperkte test. Houd rekening met endpoint NAT en persistent keepalive als dat in het ontwerp nodig is.

Verwijder de oude sleutel pas na bevestiging van alle afhankelijke clients. Bewaar geen private keys in tickets, logs of gedeelde repository's. Documenteer intrekking en datum.

---
id: linux-package-pin-hold-status
title: Package hold of version pinning herkennen vóór update
category: linux
subcategory: Pakketbeheer
description: Verklaart waarom een pakket niet wordt bijgewerkt ondanks een nieuwere versie in de repository.
kind: troubleshooting
platform: Debian en Ubuntu
difficulty: gemiddeld
tech: [APT, dpkg, Linux]
tags: [apt-mark, pinning, updates]
status: general
source: Debian apt_preferences manual | https://manpages.debian.org/apt_preferences | general | 2026-12-01
---
## Pakketbeleid nalopen

Een package hold, pinning-regel of phased update kan voorkomen dat een pakket de nieuwste zichtbare versie krijgt. Controleer package state en APT-prioriteiten voordat je de hold opheft.

```bash safe
apt-mark showhold
apt-cache policy pakketnaam
```

Zoek ook in `/etc/apt/preferences.d` en configuration management. Een hold kan een compatibiliteits- of incidentmaatregel zijn. Verwijder die niet zonder eigenaar en changegoedkeuring.

Als update noodzakelijk is, controleer afhankelijkheden en changelog en plan rollback. Verifieer na installatie de pakketversie en applicatiegezondheid.

---
id: linux-rpm-package-signature-check
title: RPM-pakketondertekening en herkomst vooraf controleren
category: linux
subcategory: Pakketbeheer
description: Controleert package-signature en bron voordat een RPM op een beheerde host wordt geïnstalleerd.
kind: procedure
platform: RHEL en RPM-afgeleiden
difficulty: gemiddeld
tech: [RPM, GPG, Linux]
tags: [rpm, signature, supply-chain]
status: general
source: RPM manual signature verification | https://rpm.org/docs/4.20.x/man/rpm.8 | general | 2026-12-01
---
## Pakket valideren

Installeer alleen RPM's uit goedgekeurde repositories of een gecontroleerde releasebron. Controleer pakketmetadata en signature met de distributieprocedure voordat je een lokaal bestand toepast.

```bash safe
rpm -Kv pakket.rpm
rpm -qpi pakket.rpm
```

De vertrouwde signing keys moeten via een onafhankelijk beheerd kanaal zijn geïnstalleerd. Een signature op zichzelf is alleen nuttig als de sleutel vertrouwd is en het pakket van de bedoelde uitgever komt.

Gebruik geen `--nosignature` of `--nodeps` om installatie af te dwingen zonder formele risicoacceptatie. Bewaar pakketversie, repository en checksum in het wijzigingsdossier.

---
id: linux-package-cache-disk-growth
title: Pakketcache-opslag onderzoeken zonder installatiebewijs te verwijderen
category: linux
subcategory: Pakketbeheer
description: Bepaalt of package caches diskgebruik veroorzaken en welke retentie de distributie hanteert.
kind: troubleshooting
platform: Linux
difficulty: beginner
tech: [Linux, APT, DNF]
tags: [package-cache, disk, cleanup]
status: general
source: DNF clean command reference | https://dnf.readthedocs.io/en/latest/command_ref.html#clean-command-ref-label | general | 2026-12-01
---
## Cachegrootte inventariseren

Package caches kunnen groeien door metadata, gedownloade pakketten of oude kernelversies. Meet eerst welke mount vol raakt en welke cachedirectories ruimte gebruiken.

```bash safe
df -hT
du -sh /var/cache/apt /var/cache/dnf 2>/dev/null
```

Bewaar installatie- en updatebewijs volgens beleid voordat je caches opruimt. Cleanupopties kunnen metadata verwijderen die een volgende update nodig heeft; voer ze uit via de package manager en volgens de onderhoudsprocedure.

Een cache verwijderen herstelt geen structurele capaciteitsgroei. Stel retentie, package mirror en monitoring af met platformbeheer.

---
id: linux-boot-systemd-default-target
title: Default systemd-target controleren bij onverwachte bootmodus
category: linux
subcategory: Bootdiagnose
description: Bepaalt waarom een host in multi-user, graphical of rescue-target start.
kind: command
platform: Linux met systemd
difficulty: beginner
tech: [systemd, boot, Linux]
tags: [target, boot, runlevel]
status: general
source: systemctl manual get-default | https://www.freedesktop.org/software/systemd/man/latest/systemctl.html | general | 2026-12-01
---
## Target en actuele toestand

Systemd targets groeperen units voor een gewenste toestand. Een host kan in rescue of emergency starten door bootparameter, dependencyfout of een gewijzigde default target.

```bash safe
systemctl get-default
systemctl list-units --type=target
cat /proc/cmdline
```

Controleer de actuele boot, kernelmeldingen en recente configuratiewijzigingen. Zet niet automatisch `multi-user.target` of `graphical.target` als default: serverrol en hardeningbaseline zijn bepalend.

Herstel alleen na root cause en met consoletoegang. Test de volgende boot gecontroleerd en verifieer essentiële services.

---
id: linux-systemd-emergency-mode-mount
title: Emergency mode onderzoeken bij mislukte verplichte mount
category: linux
subcategory: Bootdiagnose
description: Koppelt bootonderbreking aan fstab, devicebeschikbaarheid of filesystemfouten.
kind: troubleshooting
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd, fstab, Linux]
tags: [emergency-mode, boot, mounts]
status: general
source: systemd.mount manual | https://www.freedesktop.org/software/systemd/man/latest/systemd.mount.html | general | 2026-12-01
---
## Bootfout lokaliseren

Emergency mode kan ontstaan wanneer een noodzakelijke mount faalt, maar ook door andere unit- of filesystemfouten. Lees de bootmelding en controleer welke mount-unit faalde voordat je opties wijzigt.

Vergelijk `/etc/fstab`, device UUID, storagebeschikbaarheid en kernelmeldingen. Een netwerk- of removable mount kan bij boot tijdelijk ontbreken; de juiste `nofail`, automount of timeoutkeuze hangt af van de workload.

Wijzig de entry niet op afstand zonder consoletoegang en back-up. Test `findmnt --verify` en een gecontroleerde mount en plan daarna een reboot. Verifieer dat data op de juiste filesystemlocatie terechtkomt.

---
id: linux-systemd-oomd-targets
title: systemd-oomd-beschermde cgroups en actie beoordelen
category: linux
subcategory: Geheugendiagnose
description: Helpt bepalen welke cgroup systemd-oomd beëindigde en welke memory pressure eraan voorafging.
kind: troubleshooting
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd-oomd, cgroups, Linux]
tags: [oomd, memory, cgroups]
status: general
source: systemd-oomd documentation | https://www.freedesktop.org/software/systemd/man/latest/systemd-oomd.service.html | general | 2026-12-01
---
## Cgroupdruk correleren

`systemd-oomd` kan cgroups beëindigen op basis van memory pressure en configuratie, los van de klassieke kernel OOM-killer. Controleer servicejournal, cgrouphiërarchie, swap en memory pressure rond het incident.

```bash safe admin
systemctl status systemd-oomd
journalctl -u systemd-oomd -b --no-pager
systemd-cgtop
```

Een kill kan het gevolg zijn van een bewuste bescherming tegen host-lockup. Zet oomd niet uit om een dienst draaiend te houden zonder capaciteitsanalyse. Bekijk platformbeleid en gewenste targets.

Na herstel meet je workloadgeheugen, cgrouplimieten, swap en latency. Documenteer waarom een cgroup gekozen werd en welk gedrag verwacht wordt bij druk.

---
id: linux-process-cgroup-membership
title: Proces aan systemd-unit en cgroup koppelen
category: linux
subcategory: Procesdiagnose
description: Identificeert welke unit of container een PID beheert voordat procesacties worden genomen.
kind: command
platform: Linux met cgroup v2
difficulty: gemiddeld
tech: [Linux, cgroups, systemd]
tags: [cgroup, process, ownership]
status: general
source: Linux kernel cgroup v2 documentation | https://docs.kernel.org/admin-guide/cgroup-v2.html | general | 2026-12-01
---
## Beheercontext tonen

Een PID kan bij een systemd-service, container of scope horen. Koppel die context voordat je het proces stopt of limieten wijzigt.

```bash safe
cat /proc/1234/cgroup
systemctl status 1234
```

Vervang de PID door het bedoelde proces. In cgroup namespaces kan het zichtbare pad beperkt zijn; gebruik dan de tooling van de container runtime of host.

Een procesnaam kan meerdere instances omvatten. Controleer PID, starttijd, gebruiker en parent. Stop een service via de beheerde unit in plaats van een losse PID te killen, tenzij incidentprocedure dat expliciet vereist.

---
id: linux-ssh-port-custom-config
title: Afwijkende SSH-poort aan client- en serverzijde controleren
category: linux
subcategory: SSH-beheer
description: Scheidt DNS- en firewallproblemen van een mismatch tussen SSH-clientpoort en sshd-listener.
kind: troubleshooting
platform: Linux en OpenSSH
difficulty: beginner
tech: [OpenSSH, SSH, Linux]
tags: [ssh-port, firewall, connection]
status: general
source: OpenSSH sshd_config manual Port | https://man.openbsd.org/sshd_config | general | 2026-12-01
---
## Client en listener vergelijken

Controleer de clientpoort, effectieve sshd-configuratie en lokale listener. Een SSH-daemon kan op een andere poort luisteren dan de firewall of runbook aangeeft.

```bash safe admin
ss -lntp
sudo sshd -T | grep '^port '
ssh -vvv -p 2222 gebruiker@server.example
```

Gebruik alleen de goedgekeurde poort en host. Een listener kan door socket activation of een tweede daemon worden beheerd. Controleer cloud- en netwerkfirewallregels apart.

Pas poort- of firewallconfiguratie niet aan zonder een tweede beheersessie of consoletoegang. Test na wijziging vanaf een geautoriseerde client en werk documentatie bij.

---
id: linux-ssh-reverse-forwarding-policy
title: SSH reverse port forwarding beperken volgens serverbeleid
category: linux
subcategory: SSH-beveiliging
description: Legt uit hoe remote forwards netwerktoegang kunnen blootstellen en welke sshd-regels ze begrenzen.
kind: concept
platform: Linux en OpenSSH
difficulty: gevorderd
tech: [OpenSSH, SSH]
tags: [port-forwarding, ssh, security]
status: general
source: OpenSSH sshd_config manual AllowTcpForwarding | https://man.openbsd.org/sshd_config | general | 2026-12-01
---
## Forwarding-risico begrenzen

Een reverse tunnel kan een service op de clientzijde bereikbaar maken via de server. Dat kan nuttig zijn voor beheer, maar ook een onbedoelde toegangspad creëren.

Controleer gebruikersgroep, `AllowTcpForwarding`, `PermitOpen`, `GatewayPorts` en relevante `Match`-blokken. Kies een policy die alleen vereiste richting en bestemmingen toestaat. Houd rekening met bestaande integraties voordat een globale instelling verandert.

Test vanuit een aparte account en verifieer vanaf welke interfaces de forward bereikbaar is. Log eigenaar, bestemming en duur. Gebruik geen permanente tunnel als vervanging voor een goedgekeurde remote-accessarchitectuur.

---
id: linux-networkmanager-autoconnect-priority
title: NetworkManager-autoconnect-prioriteit tussen profielen onderzoeken
category: linux
subcategory: Netwerkbeheer
description: Verklaart waarom na reboot of reconnect een onverwacht netwerkprofiel actief wordt.
kind: troubleshooting
platform: Linux met NetworkManager
difficulty: gemiddeld
tech: [NetworkManager, nmcli, Linux]
tags: [autoconnect, profiles, networking]
status: general
source: NetworkManager nm-settings-nmcli documentation | https://networkmanager.pages.freedesktop.org/NetworkManager/NetworkManager/nm-settings-nmcli.html | general | 2026-12-01
---
## Profielkeuze controleren

NetworkManager kan meerdere profielen voor hetzelfde device kennen. `connection.autoconnect` en prioriteit kunnen bepalen welk profiel na boot of linkherstel wordt geactiveerd.

```bash safe
nmcli connection show
nmcli -f connection.id,connection.autoconnect,connection.autoconnect-priority connection show
```

Controleer matchingcriteria zoals interface, MAC-adres en type verbinding. Een onverwacht profiel kan IP-, DNS- of routeinstellingen veranderen.

Verander autoconnect niet op een remote host zonder consoletoegang. Test reconnect en reboot met het juiste profiel en bevestig dat de bedoelde interface en DNS actief zijn.

---
id: linux-file-watch-inotify-limit
title: Inotify-watchlimieten onderzoeken bij applicatiefouten
category: linux
subcategory: Procesbeheer
description: Controleert of de host- of gebruikerslimiet voor filesystem watches is bereikt.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, inotify, sysctl]
tags: [inotify, limits, filesystem-events]
status: general
source: Linux man-pages project inotify | https://man7.org/linux/man-pages/man7/inotify.7.html | general | 2026-12-01
---
## Limietfout correleren

Ontwikkeltools, agents en applicaties kunnen veel inotify-watches gebruiken. Een fout bij het toevoegen van een watch kan een limiet aangeven, maar ook een proces dat watches niet opruimt.

Controleer logs, aantal processen en relevante kernelparameters. Bepaal of de limiet per gebruiker of systeem geldt en welke applicaties de watches verbruiken.

Een hogere limiet kost kernelgeheugen en kan een leak maskeren. Meet de trend, bepaal eigenaar en verhoog alleen met capaciteitsonderbouwing. Na wijziging monitor je gebruik en foutmeldingen.

---
id: linux-systemd-startup-critical-chain
title: Bootvertraging met systemd critical chain lokaliseren
category: linux
subcategory: Bootdiagnose
description: Identificeert welke unit de gemeten bootketen vertraagt zonder alle services als serieel te beschouwen.
kind: command
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, boot, Linux]
tags: [boot-time, performance, critical-chain]
status: general
source: systemd-analyze manual | https://www.freedesktop.org/software/systemd/man/latest/systemd-analyze.html | general | 2026-12-01
---
## Boottijd analyseren

Systemd start onafhankelijke units parallel. De critical chain toont een afhankelijkheidspad dat de boot beïnvloedt, maar niet iedere trage unit vertraagt de uiteindelijke ready-to-use toestand.

```bash safe
systemd-analyze time
systemd-analyze critical-chain
systemd-analyze blame
```

Vergelijk meerdere boots en bepaal welke target of applicatie voor gebruikers relevant is. Een lange timeout op een niet-kritieke unit kan prominent lijken in `blame` zonder de hoofdservice te blokkeren.

Verkort geen timeouts zonder de afhankelijkheid te begrijpen. Test wijzigingen met koude en warme boot, netwerkverlies en storagevertraging. Bewaar baselinegegevens voor vergelijking.

---
id: linux-systemd-unit-disable-mask
title: Disable, stop en mask van een systemd-unit onderscheiden
category: linux
subcategory: Systemd
description: Helpt de juiste beheeractie kiezen voor een unit die niet automatisch of helemaal niet mag starten.
kind: concept
platform: Linux met systemd
difficulty: beginner
tech: [systemd, Linux]
tags: [disable, stop, mask]
status: general
source: systemctl manual enable and mask | https://www.freedesktop.org/software/systemd/man/latest/systemctl.html | general | 2026-12-01
---
## Gewenste toestand bepalen

`stop` beëindigt een actieve unit, `disable` verwijdert de automatische enablement, en `mask` voorkomt dat de unit wordt gestart via systemd. Deze acties zijn niet onderling uitwisselbaar.

```bash safe
systemctl is-active voorbeeld.service
systemctl is-enabled voorbeeld.service
```

Bepaal eerst waarom de unit draait en of andere units ervan afhankelijk zijn. Een disabled service kan via dependency alsnog starten; mask heeft een sterkere blokkering.

Pas de minimaal benodigde actie toe met goedkeuring en documenteer de gewenste toestand. Controleer na reboot of de unit zich gedraagt zoals het servicebeleid voorschrijft.

---
id: linux-binary-dynamic-library-dependency
title: Gedeelde library-afhankelijkheden van een executable onderzoeken
category: linux
subcategory: Applicatiediagnose
description: Identificeert ontbrekende shared libraries zonder een onbekend binary te starten.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, ldd, ELF]
tags: [libraries, loader, application]
status: general
source: Linux man-pages project ldd | https://man7.org/linux/man-pages/man1/ldd.1.html | general | 2026-12-01
---
## Dependency-inventarisatie

Een executable kan niet starten als de dynamic loader een vereiste library niet vindt. Gebruik pakketmetadata en veilige inspectietools om de afhankelijkheden te beoordelen.

```bash safe
file /pad/naar/programma
readelf -d /pad/naar/programma
```

Gebruik `ldd` alleen op vertrouwde binaries; de documentatie waarschuwt dat bepaalde objecten uitvoering kunnen veroorzaken. Controleer libraryversies, architecture en loader search path. Installeer ontbrekende libraries via de goedgekeurde package manager.

Wijzig `LD_LIBRARY_PATH` globaal niet als snelle fix. Een andere library kan incompatibel zijn of een securityrisico vormen. Test de binary in een geïsoleerde omgeving.

---
id: linux-command-path-which-type
title: Command-resolutie in Bash controleren met type en command -v
category: linux
subcategory: Shellbeheer
description: Spoort alias-, functie- en PATH-verschillen op wanneer een opdracht onverwacht gedrag vertoont.
kind: command
platform: Linux en Bash
difficulty: beginner
tech: [Bash, Linux]
tags: [path, aliases, command]
status: general
source: GNU Bash manual command search | https://www.gnu.org/software/bash/manual/html_node/Command-Search-and-Execution.html | general | 2026-12-01
---
## Opdrachtbron bepalen

De naam van een opdracht kan verwijzen naar een alias, shellfunctie, builtin of executable op `PATH`. Gebruik `type` en `command -v` om te achterhalen wat de shell werkelijk aanroept.

```bash safe
type -a python
command -v python
printf '%s\n' "$PATH"
```

Vergelijk dezelfde inspectie onder cron, sudo of systemd wanneer het gedrag verschilt. Een interactief alias bestaat niet automatisch voor een niet-interactieve service.

Gebruik absolute paden in beheerscripts waar betrouwbaarheid belangrijk is en controleer package ownership van de executable. Voeg geen onbekende directory vooraan aan `PATH` toe in een root-proces.

---
id: linux-shell-history-sensitive-data
title: Gevoelige waarden uit shellgeschiedenis houden
category: linux
subcategory: Beveiliging
description: Voorkomt dat wachtwoorden, tokens of persoonsgegevens in interactieve historybestanden belanden.
kind: procedure
platform: Linux en Bash
difficulty: beginner
tech: [Bash, Linux, secrets]
tags: [shell-history, credentials, privacy]
status: general
source: GNU Bash manual history facilities | https://www.gnu.org/software/bash/manual/html_node/Bash-History-Facilities.html | general | 2026-12-01
---
## Secretgebruik veilig organiseren

Geef een geheim niet als commandline-argument mee als de tool een prompt, stdin of secret store ondersteunt. Argumenten kunnen zichtbaar zijn in shell history, process listings, audit logs of terminalopnames.

Gebruik de goedgekeurde secretmanager en laat credentials roteren als ze per ongeluk zijn vastgelegd. Bash-instellingen zoals `HISTCONTROL` zijn geen betrouwbare preventie voor alle shellconfiguraties of logginglagen.

Verwijder een historyregel niet stilzwijgend als incidentbeleid bewijsbehoud vereist. Meld blootstelling, roteer de secret en volg de procedure voor logs en backups waarin die waarde kan zijn gekopieerd.

---
id: linux-rsync-delete-option-safeguard
title: Rsync --delete-risico en doelrichting vooraf controleren
category: linux
subcategory: Back-up en herstel
description: Voorkomt dat een verkeerd bron-doelpad bestaande bestanden uit de bestemming verwijdert.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, rsync]
tags: [rsync, delete, backup]
status: general
source: rsync manual delete options | https://rsync.samba.org/ftp/rsync/rsync.1.html | general | 2026-12-01
---
## Delete-plan inspecteren

`--delete` verwijdert bestanden op de bestemming die niet in de bron voorkomen. Een omgekeerde bron/doelvolgorde of foutieve mount kan zo veel data wissen.

Controleer eerst `pwd`, source, destination, mountstatus en excludes. Gebruik `--dry-run` met dezelfde flags en beoordeel ieder item met `*deleting` voordat de echte sync wordt uitgevoerd.

Gebruik een expliciete destination, geen variabele die leeg kan zijn. Stel een minimale scope in en bewaar een herstelbare snapshot of backup. De echte run moet dezelfde parameters als de dry run gebruiken en daarna worden gecontroleerd.

---
id: linux-swap-pressure-cgroup-host
title: Hostswap en cgroup memory.swap.current onderscheiden
category: linux
subcategory: Geheugendiagnose
description: Bepaalt of swapdruk hostbreed is of vooral binnen één container of service ontstaat.
kind: troubleshooting
platform: Linux met cgroup v2
difficulty: gevorderd
tech: [Linux, swap, cgroups]
tags: [swap, memory, containers]
status: general
source: Linux kernel cgroup v2 documentation | https://docs.kernel.org/admin-guide/cgroup-v2.html | general | 2026-12-01
---
## Swap op twee lagen meten

Hostbrede swapgebruik en een cgroup-limiet zijn verschillende signalen. Bekijk de globale geheugenstatus en de cgroup van de workload naast elkaar.

```bash safe
free -h
cat /proc/pressure/memory
cat /sys/fs/cgroup/memory.swap.current
```

Het cgroup-pad kan per namespace of runtime verschillen. Swapgebruik alleen betekent niet automatisch dat een host ongezond is; beoordeel memory pressure, latency, OOM-events en trend.

Verhoog swap of wijzig `memory.swap.max` niet zonder workload- en storageanalyse. Overmatige paging kan applicaties sterk vertragen. Stem limits af met platformbeheer en meet na wijziging.

---
id: linux-kernel-psi-memory-pressure
title: Linux Pressure Stall Information voor geheugenproblemen lezen
category: linux
subcategory: Prestatieanalyse
description: Gebruikt PSI als tijdsmaat voor resource-stalls naast traditionele utilizationmetingen.
kind: command
platform: Linux
difficulty: gevorderd
tech: [Linux, PSI, memory]
tags: [pressure-stall, psi, memory]
status: general
source: Linux kernel PSI documentation | https://docs.kernel.org/accounting/psi.html | general | 2026-12-01
---
## Pressure meten

Pressure Stall Information laat zien hoeveel tijd taken wachten op CPU, geheugen of I/O. Het vult `top`, `free` en device-utilization aan doordat het stalls relateert aan de systeemtijd.

```bash safe
cat /proc/pressure/cpu
cat /proc/pressure/memory
cat /proc/pressure/io
```

Vergelijk `some` en `full` over tijd en correleer met applicatielatency. Waarden zijn geen universele drempel; workload, kernel en monitoringvenster tellen mee. Containers kunnen eigen PSI-context hebben.

Gebruik PSI-trends voor capaciteitsdiagnose, niet als enige alarm. Wijzig geen limieten voordat je hebt vastgesteld welke resource de vertraging veroorzaakt.

---
id: linux-dns-hosts-file-duplicate
title: Dubbele en verouderde entries in /etc/hosts onderzoeken
category: linux
subcategory: DNS-diagnose
description: Spoort lokale overrides op die DNS-tests of applicatieverbindingen anders laten werken.
kind: troubleshooting
platform: Linux
difficulty: beginner
tech: [Linux, hosts, NSS]
tags: [hosts-file, dns, resolution]
status: general
source: Linux man-pages project hosts | https://man7.org/linux/man-pages/man5/hosts.5.html | general | 2026-12-01
---
## Lokale override vergelijken

Een entry in `/etc/hosts` kan DNS overschrijven afhankelijk van de volgorde in NSS. Controleer bestand en `nsswitch.conf` wanneer `getent`, `dig` en een applicatie verschillende resultaten geven.

```bash safe
grep -v '^[[:space:]]*#' /etc/hosts
grep '^hosts:' /etc/nsswitch.conf
getent hosts voorbeeld.invalid
```

Redigeer interne namen voordat je output deelt. Een stale entry kan een servermigratie blijven overschrijven. Wijzig het bestand alleen via de beheerde bron en verwijder geen entry zonder eigenaar te achterhalen.

Na correctie test je name resolution in de echte applicatiecontext en controleer je eventuele lokale caches.

---
id: linux-ssh-knownhosts-hashed-entries
title: Gehashte known_hosts-entries beheren zonder alle hosttrust te wissen
category: linux
subcategory: SSH-beheer
description: Legt uit hoe een specifieke hostkey-entry kan worden opgespoord wanneer hostnamen gehasht zijn.
kind: command
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, SSH]
tags: [known-hosts, hostkey, privacy]
status: general
source: OpenSSH ssh-keygen manual | https://man.openbsd.org/ssh-keygen | general | 2026-12-01
---
## Gericht beheren

`HashKnownHosts` kan hostnamen in `known_hosts` verhullen. `ssh-keygen -F` kan een host zoeken en `ssh-keygen -R` kan een specifieke hostentry verwijderen nadat de nieuwe fingerprint is geverifieerd.

```bash safe
ssh-keygen -F server.example
```

Controleer hostnaam, poortnotatie en fingerprint via een vertrouwd beheerpad. Verwijder niet het hele `known_hosts`-bestand als één host is herbouwd; dat gooit trustinformatie van andere hosts weg.

Bij onverwachte keywijziging stop je en bevestig je identiteit eerst. Volg securitybeleid en noteer de rebuild of rotatie.

---
id: linux-rsyslog-queue-disk-spool
title: Rsyslog-queuegroei onderzoeken bij onbereikbare logcollector
category: linux
subcategory: Logging
description: Herkent lokale buffering en queuegroei wanneer centrale logging tijdelijk geen berichten accepteert.
kind: troubleshooting
platform: Linux met rsyslog
difficulty: gevorderd
tech: [rsyslog, Linux, logging]
tags: [queue, syslog, disk]
status: general
source: rsyslog queue documentation | https://www.rsyslog.com/doc/concepts/queues.html | general | 2026-12-01
---
## Queue en collector checken

Een disk-assisted queue kan berichten lokaal bufferen wanneer een remote collector onbereikbaar is. Controleer queuegrootte, diskgebruik en rsysloglogs voordat de spool wordt opgeruimd.

Vergelijk DNS, route, firewall, TLS en collectorstatus. Een grote queue kan een teken zijn van langdurige outage of te lage capaciteit. Verwijderen van queuebestanden kan audit- en incidentlogs definitief verliezen.

Herstel collectorconnectiviteit en volg queue drainage gecontroleerd. Monitor vrije ruimte en ingest rate. Pas queue size of discard policy alleen aan met logging- en bewaarbeheer; documenteer welke meldingen bij overflow verloren kunnen gaan.

---
id: linux-network-interface-promiscuous-mode
title: Promiscuous mode op Linux-interface controleren
category: linux
subcategory: Netwerkbeveiliging
description: Identificeert of een interface frames buiten zijn eigen MAC-bestemming ontvangt.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, iproute2, packet capture]
tags: [promiscuous, interface, security]
status: general
source: iproute2 ip-link manual | https://man7.org/linux/man-pages/man8/ip-link.8.html | general | 2026-12-01
---
## Interfacevlag bekijken

Promiscuous mode kan legitiem nodig zijn voor bridge, hypervisor, netwerkcapture of monitoring. Onverwacht gebruik kan een configuratie- of securityvraag oproepen.

```bash safe
ip -details link show
```

Controleer welke dienst de vlag heeft aangezet en of het device onderdeel is van een bridge, bond of virtual switch. Een packet-capturetool kan de instelling tijdelijk activeren.

Schakel de mode niet uit voordat je de afhankelijkheid kent; dit kan VM- of monitoringverkeer breken. Leg doel, eigenaar en looptijd vast en verifieer dat de vlag na de taak verdwijnt indien die tijdelijk bedoeld was.

---
id: linux-file-permission-setfacl-effective
title: Effectieve POSIX ACL-rechten inclusief mask controleren
category: linux
subcategory: Rechtenbeheer
description: Verklaart waarom een ACL-entry geen toegang geeft wanneer de ACL-mask die rechten beperkt.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, ACL, getfacl]
tags: [acl, mask, permissions]
status: general
source: Linux man-pages project acl | https://man7.org/linux/man-pages/man5/acl.5.html | general | 2026-12-01
---
## Mask en entry lezen

Een named user- of group-ACL kan rechten tonen die door de ACL-mask worden beperkt. `getfacl` markeert effectieve rechten wanneer de mask de entry inperkt.

```bash safe
getfacl -p /pad/naar/bestand
```

Controleer ook de directory traversalrechten en standaard-ACL's op bovenliggende directories. Een bestand-ACL alleen garandeert geen toegang door het hele pad.

Wijzig de ACL-mask niet globaal of recursief zonder te weten welke entries daardoor meer rechten krijgen. Test als de bedoelde gebruiker en documenteer de minimale vereiste toegang.

---
id: linux-ssh-changed-user-home-permissions
title: SSH-login na home-directoryrechtenwijziging onderzoeken
category: linux
subcategory: SSH-beheer
description: Koppelt StrictModes-afwijzing aan ownership of schrijfbaarheid van home en sleutelpad.
kind: troubleshooting
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, Linux, permissions]
tags: [ssh, homedir, strictmodes]
status: general
source: OpenSSH sshd_config manual StrictModes | https://man.openbsd.org/sshd_config | general | 2026-12-01
---
## Loginpad controleren

OpenSSH kan publieke-sleutelauthenticatie weigeren als de home-directory of sleutelbestanden wijzigbaar zijn voor ongewenste accounts. Controleer de volledige padketen en effectieve `StrictModes`-instelling.

```bash safe admin
namei -l /home/gebruiker/.ssh/authorized_keys
sudo sshd -T | grep strictmodes
```

Bekijk server-authenticatielogs voor de exacte reden. De distributie kan een andere home-directory of centrale opslag gebruiken; pas standaardrechten niet blind toe.

Houd een bestaande beheerverbinding open en test een nieuwe login na een gerichte correctie. Vermijd het uitschakelen van `StrictModes` als workaround.

---
id: linux-networkmanager-device-unmanaged
title: NetworkManager-device als unmanaged herkennen
category: linux
subcategory: Netwerkbeheer
description: Onderzoekt waarom nmcli een interface niet beheert ondanks dat die fysiek aanwezig is.
kind: troubleshooting
platform: Linux met NetworkManager
difficulty: gemiddeld
tech: [NetworkManager, nmcli, Linux]
tags: [unmanaged, interface, network]
status: general
source: NetworkManager nmcli documentation | https://networkmanager.pages.freedesktop.org/NetworkManager/NetworkManager/nmcli.html | general | 2026-12-01
---
## Beheerstatus verklaren

Een interface kan unmanaged zijn doordat een ander netwerkcomponent die beheert, een configuratie-exceptie actief is of NetworkManager de interface negeert. Controleer device status en beheerconfiguratie voordat je het profiel wijzigt.

```bash safe
nmcli device status
nmcli general status
```

Vergelijk NetworkManager-configuratie met systemd-networkd, netplan, ifupdown en distributiespecifieke files. Twee netwerkbeheerders tegelijk kunnen adressen en routes laten conflicteren.

Verander `managed`-status alleen via de hoststandaard en met consoletoegang waar nodig. Test na omschakeling interface, DHCP, DNS en routes.

---
id: linux-bridge-forwarding-state
title: Linux-bridge poortstatus en forwardinggedrag controleren
category: linux
subcategory: Netwerkbeheer
description: Inventariseert bridgeleden en STP-status wanneer virtuele machines geen Layer-2-verkeer krijgen.
kind: command
platform: Linux
difficulty: gevorderd
tech: [Linux, bridge, iproute2]
tags: [bridge, virtualization, layer2]
status: general
source: iproute2 bridge manual | https://man7.org/linux/man-pages/man8/bridge.8.html | general | 2026-12-01
---
## Bridgeleden bekijken

Een bridge verbindt interfaces op Layer 2. Controleer welke poorten lid zijn, hun state, VLAN filtering en eventueel spanning-tree-status.

```bash safe
bridge link show
bridge vlan show
ip -d link show type bridge
```

Vergelijk de hostbridge met VM- of containerinterface, uplink VLAN en switchconfiguratie. Een poort in blocking/disabled state of ontbrekende VLAN membership kan verkeer tegenhouden.

Wijzig bridge/VLAN-instellingen niet remote zonder console of out-of-band herstel. Een fout kan hostmanagement en alle VM's op de bridge onderbreken. Plan tests met netwerkbeheer.

---
id: linux-systemd-networkd-status
title: systemd-networkd-configuratie en linkstatus onderzoeken
category: linux
subcategory: Netwerkbeheer
description: Controleert welke .network-configuratie op een interface matcht en welke linkstatus wordt gerapporteerd.
kind: troubleshooting
platform: Linux met systemd-networkd
difficulty: gemiddeld
tech: [systemd-networkd, Linux]
tags: [networkd, interfaces, networking]
status: general
source: systemd-networkd manual | https://www.freedesktop.org/software/systemd/man/latest/systemd-networkd.html | general | 2026-12-01
---
## Matched config bepalen

Bij hosts die systemd-networkd gebruiken, kunnen meerdere `.network`-bestanden bestaan. De eerste passende configuratie in de zoekvolgorde kan interface-instellingen bepalen.

```bash safe admin
networkctl status eth0
networkctl list
```

Controleer logs en exacte interface-identiteit. Vergelijk `Name=`, MAC- of driver-matchers, DHCP, routes en DNS. NetworkManager of een andere service hoort niet tegelijk dezelfde interface te beheren.

Wijzig config via het beheerde bestand en controleer hoe `networkctl reload` of restart de host kan beïnvloeden. Houd consoletoegang bij remote netwerkwijzigingen.

---
id: linux-ssh-hostcertificate-knownhosts
title: SSH-hostcertificaten en trusted user CA controleren
category: linux
subcategory: SSH-beveiliging
description: Verklaart hoe hostcertificaten endpoint-identiteit valideren en welke trustconfiguratie nodig is.
kind: concept
platform: Linux en OpenSSH
difficulty: gevorderd
tech: [OpenSSH, SSH CA]
tags: [host-certificates, ssh, ca]
status: general
source: OpenSSH ssh-keygen manual host certificates | https://man.openbsd.org/ssh-keygen | general | 2026-12-01
---
## CA-trust controleren

OpenSSH hostcertificaten kunnen hosts valideren via een vertrouwde CA in plaats van een losse key per server. Clientbeleid moet de juiste CA, principal en geldigheid vertrouwen.

Controleer de `@cert-authority`-entry, serverpresentatie, principal en signingproces. Een CA-key mag niet in een gewone serverconfiguratie of ticket worden gepubliceerd als private key; alleen publieke trustinformatie hoort op clients.

Een geldig certificaat kan alsnog niet passen bij de hostnaam die de client gebruikt. Gebruik verbose SSH-output om certificaatvalidatie te onderzoeken en controleer de CA-rotatie- en revocationprocedure.

---
id: linux-docker-container-log-driver
title: Docker-logdriver en containerlogrotatie controleren
category: linux
subcategory: Containerbeheer
description: Voorkomt diskuitputting door onbeperkte containerlogs en verklaart waar logs worden opgeslagen.
kind: troubleshooting
platform: Linux met Docker Engine
difficulty: gemiddeld
tech: [Docker, Linux, logging]
tags: [docker, log-driver, disk]
status: general
source: Docker logging configuration | https://docs.docker.com/engine/logging/configure/ | general | 2026-12-01
---
## Driver en rotatie bekijken

Containers kunnen logs via de daemon naar journald, json-file of een remote driver sturen. Bepaal eerst de driver en logconfiguratie; directorylocaties verschillen per driver.

```bash safe
docker info --format '{{.LoggingDriver}}'
docker inspect --format '{{.HostConfig.LogConfig.Type}} {{json .HostConfig.LogConfig.Config}}' containernaam
```

Pas rotatielimieten toe via een beheerde daemon- of serviceconfiguratie en bepaal wat bestaande containers nodig hebben om nieuwe opties te krijgen. Verwijder actieve logbestanden niet rechtstreeks.

Controleer na wijziging diskgebruik, logretentie en centrale ingest. Logs kunnen audit- of incidentbewijs bevatten; houd bewaarbeleid aan.

---
id: linux-container-pid-namespace
title: Host-PID en container-PID bij procesdiagnose koppelen
category: linux
subcategory: Containerdiagnose
description: Verklaart waarom een proces in een container een ander PID heeft dan op de host.
kind: concept
platform: Linux containers
difficulty: gemiddeld
tech: [Linux, namespaces, Docker]
tags: [pid-namespace, containers, process]
status: general
source: Linux man-pages project namespaces | https://man7.org/linux/man-pages/man7/namespaces.7.html | general | 2026-12-01
---
## PID-context noteren

Een PID namespace geeft processen binnen een container andere nummers dan de host. Een tool die in de container `PID 1` toont kan op de host een veel hoger PID hebben.

Gebruik container-runtimeinspectie om containerstatus en host PID te vinden en controleer de namespace van het proces. Noteer altijd of een PID afkomstig is uit host-, container- of orchestratorweergave.

Stuur geen `kill` naar een PID voordat je de context hebt bevestigd. Stop een workload via de runtime of orchestrator zodat graceful shutdown, healthchecks en restart policy worden gevolgd.

---
id: linux-docker-healthcheck-status
title: Docker healthcheck-status interpreteren naast container running
category: linux
subcategory: Containerbeheer
description: Onderscheidt een actief containerproces van een applicatie die de healthcheck niet haalt.
kind: troubleshooting
platform: Linux met Docker Engine
difficulty: beginner
tech: [Docker, containers, health checks]
tags: [healthcheck, docker, monitoring]
status: general
source: Dockerfile HEALTHCHECK reference | https://docs.docker.com/reference/dockerfile/#healthcheck | general | 2026-12-01
---
## Container health beoordelen

Een container kan `running` zijn terwijl de applicatie niet gereed is. Controleer de healthcheck-status, exitcodes, logs en inspectie-output.

```bash safe
docker ps
docker inspect --format '{{json .State.Health}}' containernaam
docker logs --tail 100 containernaam
```

Een healthcheck bewijst alleen dat de gedefinieerde test slaagt; een te oppervlakkige check kan een storing missen en een te strenge check kan gezonde containers markeren als unhealthy.

Bekijk interval, timeout, retries en startperiode. Pas healthcheck niet aan om een incident te verbergen. Test de check tegen zowel gezonde als falende applicatiestatus.

---
id: linux-oci-container-capabilities
title: Container Linux-capabilities inventariseren en beperken
category: linux
subcategory: Containerbeveiliging
description: Controleert welke kernelcapabilities een container krijgt en of die nodig zijn voor de workload.
kind: reference
platform: Linux containers
difficulty: gevorderd
tech: [Linux, OCI, Docker]
tags: [capabilities, containers, least-privilege]
status: general
source: Docker runtime privilege documentation | https://docs.docker.com/engine/containers/run/#runtime-privilege-and-linux-capabilities | general | 2026-12-01
---
## Capabilityset controleren

Linux capabilities verdelen privileges in kleinere rechten dan volledig root. Containers krijgen een runtime-afhankelijke set; `--privileged` geeft veel bredere hosttoegang en hoort een uitzonderlijke maatregel te zijn.

Inventariseer de huidige security options en bepaal per capability welke feature die nodig heeft. Gebruik least privilege en test netwerk, filesystem en devicegedrag na beperking.

Een container rootgebruiker is niet automatisch gelijk aan hostroot door namespaces, maar configuratie en runtime kunnen dat risico sterk veranderen. Beoordeel user namespaces, mounts, devices en seccomp samen.

---
id: linux-bash-shebang-interpreter
title: Shebang en scriptinterpreter bij exec-format-fout controleren
category: linux
subcategory: Scripting
description: Spoort ontbrekende interpreter, CRLF-regeleinden of niet-uitvoerbare scripts op.
kind: troubleshooting
platform: Linux
difficulty: beginner
tech: [Linux, Bash, file]
tags: [shebang, scripts, exec-format]
status: general
source: Linux man-pages project execve | https://man7.org/linux/man-pages/man2/execve.2.html | general | 2026-12-01
---
## Interpreterpad controleren

Een shellscript kan met `Exec format error` of `bad interpreter` falen wanneer de shebang ontbreekt, de interpreter niet bestaat, het bestand CRLF gebruikt of execute-bit ontbreekt.

```bash safe
head -n 1 script.sh
file script.sh
stat -c '%A %a %n' script.sh
```

Controleer de interpreter op de host en de regeleinden vóór conversie. Gebruik een versiebeheer- of editorinstelling die line endings consistent houdt.

Maak een script alleen uitvoerbaar na review van de inhoud en bron. Een geldige shebang maakt een onbekend script niet veilig.

---
id: linux-bash-set-e-pitfalls
title: set -e-valkuilen in Bash-foutafhandeling herkennen
category: linux
subcategory: Scripting
description: Verklaart waarom errexit niet elke mislukte opdracht afvangt en hoe scripts expliciet fouten behandelen.
kind: concept
platform: Linux en Bash
difficulty: gevorderd
tech: [Bash, Linux]
tags: [errexit, error-handling, scripts]
status: general
source: GNU Bash manual set builtin | https://www.gnu.org/software/bash/manual/html_node/The-Set-Builtin.html | general | 2026-12-01
---
## Fouten expliciet afhandelen

`set -e` kent uitzonderingen voor onder meer conditionals, lijsten en pipelines. Het is geen volledige exception-handlinglaag en kan een script onverwacht beëindigen of juist niet op de verwachte plek stoppen.

Controleer kritieke opdrachten expliciet met `if`, `||` of statuscontrole en geef een duidelijke foutmelding. Combineer pipelinegedrag bewust met `pipefail` en test failures in elke stap.

Gebruik `trap` voor opruiming maar behoud de oorspronkelijke exitstatus. Voeg foutafhandeling incrementeel toe en test normale, lege en foutieve invoer voordat een script geautomatiseerd draait.

---
id: linux-curl-http-redirect-chain
title: HTTP-redirectketen met curl onderzoeken
category: linux
subcategory: Applicatiediagnose
description: Toont statuscodes en redirectbestemmingen zonder automatisch gevoelige headers door te sturen.
kind: command
platform: Linux
difficulty: beginner
tech: [curl, HTTP, Linux]
tags: [redirects, http, curl]
status: general
source: curl manual redirect options | https://curl.se/docs/manpage.html | general | 2026-12-01
---
## Redirects zichtbaar maken

Een client kan doorsturen tussen HTTP en HTTPS, hostnamen of login endpoints. Bekijk eerst de response zonder redirects te volgen en noteer `Location` plus statuscode.

```bash safe
curl -sS -D - -o /dev/null https://voorbeeld.invalid/
```

Gebruik echte, toegestane endpoints. `-L` volgt redirects, maar beoordeel eerst hostwissels en of een client auth headers of cookies naar een andere host zou kunnen sturen. Vermijd tokens in commandline en logs.

Een redirect kan door load balancer, proxy of applicatie worden gegenereerd. Correleer met serverlogs en DNS om de bron vast te stellen.

---
id: linux-curl-dns-ip-resolve
title: Curl naar één IP testen met behoud van TLS-hostnaam
category: linux
subcategory: Netwerkdiagnose
description: Scheidt DNS-resolutie van een endpointprobleem terwijl HTTP Host en TLS SNI behouden blijven.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [curl, DNS, TLS]
tags: [resolve, dns, load-balancer]
status: general
source: curl manual --resolve | https://curl.se/docs/manpage.html | general | 2026-12-01
---
## DNS isoleren

Met `--resolve` kan curl een hostname tijdelijk naar een gekozen IP-adres sturen terwijl de URL-hostname behouden blijft voor TLS SNI en HTTP. Dit is nuttig om load-balancer of DNS-issues te onderscheiden.

```bash safe
curl --resolve voorbeeld.invalid:443:192.0.2.10 https://voorbeeld.invalid/
```

Gebruik alleen een IP-adres dat je mag testen. Het documentatieadres is placeholder. Deze test omzeilt DNS voor die curl-run; hij is geen permanente fix en verandert niet de resolver van de host.

Vergelijk met normale DNS-resolutie en test de bedoelde certificaatketen. Deel geen responseheaders met secrets.

---
id: linux-https-proxy-ca-bundle
title: TLS-inspectieproxy en CA-bundel op Linux onderzoeken
category: linux
subcategory: TLS-diagnose
description: Onderscheidt ontbrekende lokale trust van servercertificaat- of proxyconfiguratieproblemen.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, TLS, CA]
tags: [ca-bundle, proxy, certificates]
status: general
source: OpenSSL verification options | https://docs.openssl.org/3.5/man1/openssl-verification-options/ | general | 2026-12-01
---
## Trustketen per route vergelijken

Een HTTPS-client kan een private CA nodig hebben, of een TLS-inspectieproxy kan een ander certificaat presenteren dan de origin. Controleer issuer, trust store, proxyvariabelen en clientconfiguratie.

Vergelijk met een goedgekeurde client en netwerkroute. Voeg alleen de officiële organisatie-CA via het beheerde certificaatproces toe. Download geen willekeurig rootcertificaat uit een foutmelding en schakel verificatie niet uit.

Na trust-update controleer je één applicatie en de systeemtrust store. Houd rekening met containers die een eigen CA bundle gebruiken. Documenteer welke laag het certificaat presenteert.

---
id: linux-http-proxy-no-proxy-mismatch
title: NO_PROXY-mismatch bij interne Linux-services diagnosticeren
category: linux
subcategory: Netwerkbeheer
description: Spoort hostname-, domein- of poortpatroonverschillen op die interne requests via een proxy sturen.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, HTTP proxy, curl]
tags: [no-proxy, proxy, networking]
status: general
source: curl proxy documentation | https://curl.se/docs/manpage.html | general | 2026-12-01
---
## Proxy bypass controleren

`NO_PROXY`-matching verschilt per client en kan hostname, domeinsuffix, IP of poort anders behandelen. Een interne request die onbedoeld via de proxy gaat kan DNS-, TLS- of toegangsproblemen geven.

Controleer de veilige proxy-instellingen van het proces en test met een bekende interne hostname. Gebruik verbose curl-output om te zien of een proxy wordt gebruikt; filter credentials uit de output.

Pas `NO_PROXY` gericht aan en test zowel de interne service als externe bestemming. Een te brede bypass kan securityinspectie omzeilen; volg het netwerkbeleid.

---
id: linux-ca-certificate-expiry-inventory
title: Lokale CA-certificaten en verloopdatum inventariseren
category: linux
subcategory: TLS-diagnose
description: Controleert certificaatbestanden en geldigheidsvensters voordat TLS-problemen breed worden gemeld.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, OpenSSL, certificates]
tags: [certificate, expiry, ca]
status: general
source: OpenSSL x509 manual | https://docs.openssl.org/3.5/man1/openssl-x509/ | general | 2026-12-01
---
## Certificaatdetails lezen

Controleer onderwerp, issuer en geldigheidsdatum van een PEM-certificaat met de lokale OpenSSL-tool. Dit kan helpen bepalen of het bestand zelf verlopen is of dat een andere keten wordt gebruikt.

```bash safe
openssl x509 -in certificate.pem -noout -subject -issuer -dates
```

Controleer dat dit het certificaat is dat de applicatie werkelijk laadt. Trust stores en containers kunnen meerdere bestanden gebruiken. Behandel private keys als geheimen en toon die nooit met een dumpopdracht.

Rotatie volgt de PKI-procedure: valideer nieuwe keten, deploy, herstart/reload waar nodig en monitor clients. Bewaar rollbackmateriaal volgens sleutelbeheerbeleid.

---
id: linux-process-environment-secret-exposure
title: Secrets in process arguments en omgevingsvariabelen risico beoordelen
category: linux
subcategory: Beveiliging
description: Verklaart hoe credentials in commandlines of environments zichtbaar kunnen worden voor andere processen en logs.
kind: concept
platform: Linux
difficulty: gevorderd
tech: [Linux, process security, secrets]
tags: [secrets, commandline, environment]
status: general
source: Linux man-pages project proc_pid_cmdline | https://man7.org/linux/man-pages/man5/proc_pid_cmdline.5.html | general | 2026-12-01
---
## Secrettransport beperken

Wachtwoorden en tokens als commandline-argument kunnen zichtbaar worden in process listings, audit logging, crash reports of shell history. Omgevingsvariabelen kunnen eveneens in procesinspectie of dumps terechtkomen.

Gebruik een secret store, restricted file descriptor, interactieve prompt of platformsecretmechanisme dat voor de applicatie is ontworpen. Beperk `/proc`-toegang, maar vertrouw daar niet als enige bescherming op.

Als een secret is blootgesteld, roteer die en onderzoek logs, backups en process dumps volgens incidentbeleid. Gebruik geen plaintext secret in een herbruikbare shell history.

---
id: linux-cron-output-mail-delivery
title: Cron-taakuitvoer en lokale mailaflevering controleren
category: linux
subcategory: Taakplanning
description: Spoort ontbrekende cron-resultaten op wanneer output via lokale mail wordt verzonden.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [cron, mail, Linux]
tags: [cron, output, monitoring]
status: general
source: crontab manual | https://man7.org/linux/man-pages/man5/crontab.5.html | general | 2026-12-01
---
## Outputroute nagaan

Cron kan standaard uitvoer mailen als een lokale mailvoorziening is ingericht. Ontbrekende mail kan betekenen dat de taak niet draaide, output leeg was of lokale aflevering niet is geconfigureerd.

Controleer cron-daemonstatus, logs, crontab-eigenaar en `MAILTO`-instelling. Voor productie is expliciete logging en monitoring vaak betrouwbaarder dan alleen lokale mail.

Zorg dat output geen secrets bevat en dat logs roteren. Test een geplande run met dezelfde gebruiker en omgeving en controleer exitcode plus downstream monitoring.

---
id: linux-log-timestamps-timezone-normalize
title: Tijdzoneverschillen in Linux-logs normaliseren
category: linux
subcategory: Logging
description: Voorkomt foutieve eventvolgorde wanneer lokale tijd, UTC en applicatietijdstempels door elkaar lopen.
kind: procedure
platform: Linux
difficulty: beginner
tech: [Linux, journalctl, timezone]
tags: [timezone, logs, incident]
status: general
source: systemd journalctl time documentation | https://www.freedesktop.org/software/systemd/man/latest/journalctl.html | general | 2026-12-01
---
## Tijdlijn naar UTC brengen

Logbronnen kunnen timestamps in lokale tijd, UTC of applicatiespecifieke zones tonen. Leg de hosttijdzone, klokstatus en de tijdzone van elk exportformaat vast voordat je events ordent.

```bash safe
date -u
journalctl --utc -b --since '2026-12-01 08:00' --until '2026-12-01 09:00'
```

Gebruik een gemeenschappelijk UTC-venster voor correlatie en bewaar de originele timestamps. Een tijdsprong of unsynchronized clock kan volgorde en tokenvalidatie beïnvloeden.

Noem expliciet de tijdzone in tickets en escalaties. Zet niet de systeemtijd van een productiehost om alleen om logs te laten matchen.

---
id: linux-systemd-service-reload-support
title: Ondersteuning voor service-reload controleren vóór configuratiewijziging
category: linux
subcategory: Systemd
description: Bepaalt of een applicatie configuratie kan herladen zonder volledige procesrestart.
kind: reference
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, Linux]
tags: [reload, service, maintenance]
status: general
source: systemd.service manual ExecReload | https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html | general | 2026-12-01
---
## Reloadgedrag bevestigen

`systemctl reload` werkt alleen wanneer de unit een reloadactie heeft en de applicatie configuratie veilig opnieuw kan inlezen. Een reload kan ook asynchroon zijn of alleen een signaal sturen.

```bash safe
systemctl show voorbeeld.service --property=CanReload,ExecReload
systemctl cat voorbeeld.service
```

Controleer applicatiedocumentatie en effect van de reload. Als niet ondersteund, plan dan een restart met verwachte impact en rollback. Een succesvolle systemctl exitcode garandeert niet dat nieuwe instellingen geldig zijn.

Na reload controleer je logs, healthcheck en actieve configuratie. Documenteer of een toekomstige wijziging een reload of volledige restart vereist.

---
id: linux-network-socket-udp-port-owner
title: UDP-poortgebruik op Linux onderzoeken
category: linux
subcategory: Netwerkdiagnose
description: Identificeert processen die een UDP-poort binden wanneer DNS, syslog of applicatieverkeer ontbreekt.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, ss, UDP]
tags: [udp, ports, network]
status: general
source: Linux man-pages project ss | https://man7.org/linux/man-pages/man8/ss.8.html | general | 2026-12-01
---
## UDP sockets bekijken

UDP heeft geen TCP-handshake of `LISTEN`-toestand. Bekijk gebonden UDP-sockets en koppel die aan processen.

```bash safe admin
sudo ss -lunp
```

Controleer lokaal adres, poort, device en namespace. Een bind op loopback is niet gelijk aan een bind op alle interfaces. Firewallregels en routing kunnen UDP apart filteren.

Stop geen proces voordat de service-eigenaar en afhankelijkheden zijn vastgesteld. Gebruik een geautoriseerde packet capture om ontvangst te verifiëren en beperk payloadverzameling wegens privacy.

---
id: linux-kernel-ring-buffer-rate-limit
title: Kernelmeldingen en rate limiting bij herhaalde foutevents beoordelen
category: linux
subcategory: Logging
description: Herkent dat kernelmeldingen kunnen worden beperkt terwijl een fout zich vaker voordoet.
kind: concept
platform: Linux
difficulty: gemiddeld
tech: [Linux, kernel, dmesg]
tags: [kernel-logs, rate-limit, incidents]
status: general
source: Linux kernel printk documentation | https://docs.kernel.org/core-api/printk-basics.html | general | 2026-12-01
---
## Herhaalde events duiden

De kernel kan identieke berichten beperken om log-overstroming te voorkomen. Het aantal zichtbare regels hoeft daardoor niet gelijk te zijn aan het aantal onderliggende events.

Vergelijk `dmesg`/journal met drivercounters, monitoring en applicatielogs. Let op meldingen dat berichten zijn suppressed. Verzamel ook tijdsinterval en hardware- of interfacecounters.

Verhoog printk-limieten niet zonder opslag- en observability-impact te beoordelen. Een storm van kernelmeldingen kan een logvolumeprobleem veroorzaken. Los de onderliggende eventbron op en stem loggingaanpassing met platformbeheer af.

---
id: linux-shell-command-timeout
title: Langlopende shellopdracht begrenzen met timeout
category: linux
subcategory: Beheerprocessen
description: Beperkt een diagnoseopdracht die anders onbeperkt kan wachten op netwerk of storage.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, Coreutils, timeout]
tags: [timeout, command, operations]
status: general
source: GNU Coreutils manual timeout | https://www.gnu.org/software/coreutils/manual/html_node/timeout-invocation.html | general | 2026-12-01
---
## Looptijd begrenzen

Een netwerk- of filesystemopdracht kan lang blijven wachten. `timeout` kan een maximale runtime afdwingen zodat een script verder kan met foutafhandeling.

```bash safe
timeout 20s getent hosts voorbeeld.invalid
```

De exitstatus kan aangeven dat de timeout is bereikt; behandel die apart van een normale opdrachtfout. Een proces dat signalen negeert of child-processen start kan extra opties of process-groupbeheer nodig hebben.

Gebruik een passende limiet die rekening houdt met normale latency. Een te korte timeout kan gezonde transacties als fout markeren. Log opdracht, duur en status zonder secrets.

---
id: linux-timeout-process-tree-cleanup
title: Timeout en child-processen in beheerscripts veilig afhandelen
category: linux
subcategory: Scripting
description: Voorkomt dat achtergebleven child-processen doorlopen nadat een shellwrapper is verlopen.
kind: reference
platform: Linux
difficulty: gevorderd
tech: [Linux, timeout, process groups]
tags: [timeout, children, scripting]
status: general
source: GNU Coreutils manual timeout | https://www.gnu.org/software/coreutils/manual/html_node/timeout-invocation.html | general | 2026-12-01
---
## Processgroep begrijpen

Een wrapper kan child-processen starten die na timeout blijven bestaan, afhankelijk van signalen en process group. Controleer welk PID wordt beëindigd en of subprocessen een eigen sessie vormen.

Test gedrag met niet-destructieve opdrachten en gebruik een passende signal escalation alleen als die door de applicatie is getest. Een harde kill kan buffers of transacties verliezen.

Voor langlopende workloads is een service manager, job queue of orchestrator vaak geschikter dan een losse shelltimeout. Leg graceful shutdown, maximale looptijd en cleanup vast.

---
id: linux-disk-io-error-kernel-correlatie
title: Blockdevice-I/O-fouten aan filesystem en workload koppelen
category: linux
subcategory: Opslagdiagnose
description: Verzamelt kernelmeldingen en mountmapping bij I/O errors of remount-read-only events.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, block devices, storage]
tags: [io-error, block-device, filesystem]
status: general
source: Linux kernel block layer documentation | https://docs.kernel.org/block/ | general | 2026-12-01
---
## Device en tijdstip vastleggen

I/O errors kunnen van disk, controller, virtuele storage, SAN of transport komen. Leg kernelmeldingen, device mapping en mountpoint vast voordat je filesystemherstel start.

```bash safe admin
journalctl -k -b --grep='I/O error|Buffer I/O|reset' --no-pager
lsblk -o NAME,TYPE,SIZE,FSTYPE,MOUNTPOINTS,UUID
```

Correlleer timestamps met hypervisor, array en BMC-events. Een filesystem repair zonder stabiele storage kan de schade vergroten.

Prioriteer back-up- en replica status en betrek storagebeheer. Herstelacties zoals offline fsck volgen pas na beoordeling van devicegezondheid en applicatieconsistente snapshot.

---
id: linux-dns-resolvectl-query-interface
title: systemd-resolved-query per interface testen
category: linux
subcategory: DNS-diagnose
description: Onderzoekt welke DNS-server bij een specifieke interface of domeinroute wordt gebruikt.
kind: command
platform: Linux met systemd-resolved
difficulty: gemiddeld
tech: [Linux, systemd-resolved, DNS]
tags: [resolvectl, interface, split-dns]
status: general
source: resolvectl manual | https://www.freedesktop.org/software/systemd/man/latest/resolvectl.html | general | 2026-12-01
---
## Interfacegebonden query

Bij VPN of meerdere adapters kan een query via verschillende link-specifieke resolvers lopen. Bekijk eerst `resolvectl status` en query daarna met de relevante interface.

```bash safe
resolvectl status
resolvectl query --interface=eth0 voorbeeld.invalid
```

Gebruik de echte interface en een toegestane naam. Controleer domeinroutes, DNSSEC-status en antwoordbron. Een interfacegebonden query kan niet precies hetzelfde pad volgen als de applicatie.

Wijzig split-DNS instellingen pas na afstemming met netwerk- en securitybeheer. Test interne én externe namen na een change.

---
id: linux-firewall-icmp-policy
title: ICMP-firewallbeleid onderscheiden van hostbereikbaarheid
category: linux
subcategory: Netwerkdiagnose
description: Voorkomt dat een mislukte ping wordt geïnterpreteerd als bewijs dat een host of service offline is.
kind: concept
platform: Linux
difficulty: beginner
tech: [Linux, ICMP, firewall]
tags: [icmp, ping, firewall]
status: general
source: nftables manual | https://netfilter.org/projects/nftables/manpage.html | general | 2026-12-01
---
## Ping is één signaal

ICMP Echo kan door host- of netwerkbeleid worden geblokkeerd terwijl een TCP-service bereikbaar is. Andersom kan een host ping beantwoorden terwijl de applicatiepoort dicht is.

Test het protocol dat bij de storing hoort en controleer route en service listener. Gebruik `ping` als beperkte bereikbaarheidstest, niet als enige healthcheck.

Firewallregels voor ICMP kunnen nodig zijn voor path-MTU discovery en foutmeldingen. Schakel ICMP niet volledig uit zonder netwerkarchitectuur te beoordelen. Stem policy af met netwerkbeheer en test verwachte foutmeldingen.

---
id: linux-ipv6-default-route-diagnose
title: IPv6-default route en router advertisements controleren
category: linux
subcategory: Netwerkdiagnose
description: Onderzoekt waarom een host IPv6-verkeer anders routeert dan IPv4.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, IPv6, iproute2]
tags: [ipv6, route, router-advertisement]
status: general
source: iproute2 ip-route manual | https://man7.org/linux/man-pages/man8/ip-route.8.html | general | 2026-12-01
---
## Default route bekijken

Een host kan een IPv6-adres hebben maar geen bruikbare default route, of een router advertisement kan onverwacht een route toevoegen. Controleer IPv6-adressen, routes en neighbor status.

```bash safe
ip -6 address show
ip -6 route show
ip -6 route get 2001:db8::10
```

Het documentatieprefix is een placeholder. Vergelijk met router- en VLANconfiguratie. IPv4 connectivity zegt niets over IPv6 firewall of DNS-recordselectie.

Wijzig RA-acceptatie of statische routes niet globaal zonder netwerkontwerp te controleren. Test een dual-stack applicatie op beide families.

---
id: linux-user-process-ulimit-file-size
title: Shellproceslimieten voor file size en descriptors uitlezen
category: linux
subcategory: Procesbeheer
description: Controleert inherited resource limits wanneer een proces eerder stopt dan verwacht.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, ulimit, procfs]
tags: [ulimit, resource-limits, process]
status: general
source: Linux man-pages project getrlimit | https://man7.org/linux/man-pages/man2/getrlimit.2.html | general | 2026-12-01
---
## Limieten vergelijken

Een proces kan soft- en hard resource limits erven van zijn parent. Een file-size limit kan output afkappen; een open-file limit kan sockets of files blokkeren.

```bash safe
ulimit -a
cat /proc/1234/limits
```

De interactieve shell is niet noodzakelijk dezelfde context als systemd, cron of een container. Controleer de limieten van het daadwerkelijke proces en de unit/runtimeconfiguratie.

Verhoog grenzen alleen na capaciteits- en applicatieanalyse. Een onbeperkte limiet kan hostresources uitputten. Documenteer de waarde, scope en reden.

---
id: linux-process-nofile-parent-inheritance
title: Inherited resource limits van parentprocessen begrijpen
category: linux
subcategory: Procesbeheer
description: Verklaart waarom systemd, cron en interactieve shells verschillende soft limits geven.
kind: concept
platform: Linux
difficulty: gemiddeld
tech: [Linux, systemd, resource limits]
tags: [inheritance, limits, process]
status: general
source: Linux man-pages project getrlimit | https://man7.org/linux/man-pages/man2/getrlimit.2.html | general | 2026-12-01
---
## Herkomst van limieten

Een proces erft resource limits wanneer het wordt gestart. Daarom kan dezelfde binary andere limieten zien onder een shell, systemd-unit, cron of container runtime.

Vergelijk `/proc/<pid>/limits` van het werkelijke proces met de unit- of runtimeconfiguratie. Controleer ook PAM-limits en user manager als de service via een login context start.

Een instelling in `/etc/security/limits.conf` geldt niet noodzakelijk voor system services. Kies het configuratiepunt dat de betreffende procesmanager daadwerkelijk gebruikt en test na een nieuwe start.

---
id: linux-oom-swapfile-ownership-permissions
title: Swapfile-eigenaarschap en permissies valideren
category: linux
subcategory: Geheugenbeheer
description: Controleert dat een swapfile niet toegankelijk is voor gewone gebruikers voordat deze wordt geactiveerd.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, swap, permissions]
tags: [swapfile, security, memory]
status: general
source: Linux man-pages project swapon | https://man7.org/linux/man-pages/man8/swapon.8.html | general | 2026-12-01
---
## Swapfile beveiligen

Een swapfile kan geheugeninhoud bevatten. Controleer filesystemondersteuning, eigenaarschap en mode voordat je een nieuw swapbestand activeert.

```bash safe admin
stat -c '%U:%G %a %n' /swapfile
swapon --show
```

Veel systemen vereisen dat de swapfile niet leesbaar is voor gewone gebruikers. Aanmaak- en resizeprocedures verschillen per filesystem en kunnen sparse files afwijzen.

Gebruik een goedgekeurd proces voor cryptographic swap en hibernation. Wijzig actieve swap niet zonder workload- en capaciteitsanalyse. Controleer na activering device, prioriteit en monitoring.

---
id: linux-journal-access-group
title: Toegang tot systemd-journal per gebruiker beoordelen
category: linux
subcategory: Logging
description: Bepaalt of een gebruiker system logs kan lezen via groepslidmaatschap en lokale policy.
kind: reference
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, journald, Linux]
tags: [journal-access, permissions, audit]
status: general
source: journalctl manual permissions | https://www.freedesktop.org/software/systemd/man/latest/journalctl.html | general | 2026-12-01
---
## Leestoegang controleren

Toegang tot system journal kan via root, aanvullende groepen of distributiepolicy worden geregeld. Niet iedere gebruiker hoort alle hostlogs te kunnen lezen.

```bash safe
id gebruiker
journalctl --user --no-pager
```

Gebruik een gecontroleerde test met de bedoelde account en identificeer welke logscope nodig is. Groepslidmaatschap kan toegang geven tot gevoelige systeeminformatie en moet least privilege volgen.

Verander `systemd-journal`-lidmaatschap niet zonder data-classificatie en goedkeuring. Controleer na wijziging opnieuw logincontext en auditregistratie.

---
id: linux-journald-rate-limit-drop
title: Journald-rate-limiting en dropped messages onderzoeken
category: linux
subcategory: Logging
description: Herkent dat lograte limiting berichten kan laten wegvallen tijdens een foutstorm.
kind: troubleshooting
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd, journald, Linux]
tags: [rate-limit, journal, dropped-logs]
status: general
source: journald.conf manual rate limiting | https://www.freedesktop.org/software/systemd/man/latest/journald.conf.html | general | 2026-12-01
---
## Logstorm analyseren

Journald kan rate limiting toepassen om een logstorm en resource-uitputting te beperken. Controleer meldingen over suppressed berichten en de effectieve rate-limitinstellingen.

```bash safe admin
systemd-analyze cat-config systemd/journald.conf
journalctl -b --grep='Suppressed|Rate limit' --no-pager
```

Afwezigheid van een bericht kan betekenen dat de bron niets logde of dat rate limiting of forwarding het onderdrukte. Correlleer met service counters en centrale logs.

Verhoog limieten niet zonder te bepalen waarom de applicatie zoveel berichten produceert en hoeveel opslag de extra logs kosten. Corrigeer de foutbron en bewaak retentie.

---
id: linux-docker-network-published-ports
title: Gepubliceerde Docker-poorten en hostbindadres controleren
category: linux
subcategory: Containerbeheer
description: Controleert of een containerpoort op alleen loopback of op alle hostinterfaces is gepubliceerd.
kind: command
platform: Linux met Docker Engine
difficulty: beginner
tech: [Docker, Linux, networking]
tags: [docker, ports, exposure]
status: general
source: Docker port publishing documentation | https://docs.docker.com/engine/network/port-publishing/ | general | 2026-12-01
---
## Bindadres inspecteren

Een containerport die gepubliceerd is zonder expliciet hostadres kan op bredere interfaces bereikbaar zijn dan verwacht. Bekijk de runtimeconfiguratie en hostlistener.

```bash safe
docker port containernaam
docker inspect --format '{{json .HostConfig.PortBindings}}' containernaam
ss -lnt
```

Vergelijk de binding met security group, hostfirewall en container netwerk. Een hostport op loopback is anders dan een wildcard binding. Controleer IPv4 en IPv6.

Beperk publicatie tot benodigde adressen en poorten en hermaak de container via de beheerde deploymentbron. Test extern bereik alleen vanaf goedgekeurde netwerken.

---
id: linux-container-bind-mount-readonly
title: Container bind mounts controleren op read-only instelling
category: linux
subcategory: Containerbeheer
description: Inventariseert hostpaden die in een container zijn gemount en of schrijfwijzigingen zijn toegestaan.
kind: command
platform: Linux met Docker Engine
difficulty: gemiddeld
tech: [Docker, Linux, mounts]
tags: [bind-mount, container, data]
status: general
source: Docker bind mounts documentation | https://docs.docker.com/engine/storage/bind-mounts/ | general | 2026-12-01
---
## Mounts inspecteren

Een bind mount geeft een container toegang tot een hostpad. Controleer bron, bestemming, read/write-status en eventuele propagation voordat je een container onderzoekt of wijzigt.

```bash safe
docker inspect --format '{{json .Mounts}}' containernaam
```

Een writable host mount vergroot de impact van een gecompromitteerde container. Gebruik waar mogelijk read-only en beperk hostpaden tot de benodigde directory. Let op dat read-only geen bescherming tegen toegang tot andere mounts geeft.

Wijzig mounts via deployment config en test dataflow. Maak een back-up voor applicatiegegevens voordat een volume wordt ontkoppeld.

---
id: linux-ssh-server-banner-policy
title: SSH-serverbanner en legal notice controleren
category: linux
subcategory: SSH-beheer
description: Onderscheidt pre-authentication banner van hostidentiteit en controleert organisatiebeleid.
kind: reference
platform: Linux en OpenSSH
difficulty: beginner
tech: [OpenSSH, SSH]
tags: [banner, legal, ssh]
status: general
source: OpenSSH sshd_config manual Banner | https://man.openbsd.org/sshd_config | general | 2026-12-01
---
## Bannerinstelling

OpenSSH kan vóór authenticatie een bannerbestand tonen. Een loginmelding na authenticatie is een ander mechanisme en kan door shellprofiel of motd worden geleverd.

Controleer `Banner` in de effectieve serverconfiguratie, bestandspad, rechten en inhoud. Laat juridische tekst goedkeuren door de organisatie; vermeld geen interne hostinformatie die niet bedoeld is voor extern gebruik.

Test de banner vanaf een geautoriseerde client en controleer of automatisering hierdoor niet onverwacht faalt. Wijzig de SSH-daemonconfiguratie alleen volgens de remote-access changeprocedure.

---
id: linux-ssh-authentication-method-order
title: SSH-authenticatiemethoden en serverbeleid vergelijken
category: linux
subcategory: SSH-beheer
description: Verklaart waarom een client wachtwoordauthenticatie aanbiedt terwijl sleuteltoegang verwacht wordt.
kind: troubleshooting
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, Linux]
tags: [authentication, publickey, ssh]
status: general
source: OpenSSH sshd_config manual AuthenticationMethods | https://man.openbsd.org/sshd_config | general | 2026-12-01
---
## Onderhandelde methode bepalen

OpenSSH-client en server kunnen meerdere authenticatiemethoden aanbieden, maar serverbeleid kan een specifieke volgorde of combinatie eisen. Gebruik verbose clientlog en server-auth logs om te zien waar het aanbod stopt.

Controleer effectieve `PubkeyAuthentication`, `PasswordAuthentication`, `AuthenticationMethods`, `Match`-blokken en accountstatus. Vertrouw niet op een configbestand zonder `sshd -T`-uitvoer voor de betreffende context.

Schakel zwakkere methoden niet in om een login te forceren. Herstel sleutel, account of policy volgens securitybeheer. Test een tweede sessie voordat bestaande toegang wordt gesloten.

---
id: linux-linux-auditd-status
title: Auditd-service en auditlogbeschikbaarheid controleren
category: linux
subcategory: Audit en logging
description: Verifieert of auditregels en kernel events lokaal worden vastgelegd volgens baseline.
kind: command
platform: Linux met auditd
difficulty: gemiddeld
tech: [Linux, auditd]
tags: [auditd, compliance, logs]
status: general
source: Linux audit userspace documentation | https://github.com/linux-audit/audit-userspace | general | 2026-12-01
---
## Auditpad controleren

Controleer of de auditdaemon actief is, of de kernel auditstatus beschikbaar is en of de diskruimte voor auditlogs voldoende blijft.

```bash safe admin
systemctl status auditd
sudo auditctl -s
```

Auditregels kunnen security- en compliancegevoelige gegevens bevatten. Deel ze uitsluitend via goedgekeurde kanalen. Een actieve daemon bewijst niet dat de juiste regels geladen zijn; vergelijk de baseline en gecentraliseerde ingest.

Wijzig auditbeleid niet om diskdruk op te lossen zonder compliance-eigenaar. Gebruik bewaarbeleid en gecontroleerde archivering. Bevestig dat events de collector bereiken.

---
id: linux-audit-log-disk-space
title: Auditlog-schijfruimte en actie bij vol volume controleren
category: linux
subcategory: Audit en logging
description: Beoordeelt auditd-retentie en failure actions voordat logrotatie wordt aangepast.
kind: troubleshooting
platform: Linux met auditd
difficulty: gevorderd
tech: [Linux, auditd, storage]
tags: [audit-log, disk, retention]
status: general
source: auditd configuration manual | https://man7.org/linux/man-pages/man5/auditd.conf.5.html | general | 2026-12-01
---
## Retentie en ruimte

Een vol auditvolume kan de auditdaemon laten stoppen, berichten verliezen of volgens policy een actie uitvoeren. Controleer vrije ruimte, rotatieconfiguratie, auditlogs en centrale forwarding.

```bash safe admin
df -hT /var/log/audit
sudo auditctl -s
```

Wis auditlogs niet handmatig zonder bewaarplicht en bewijsbehoud te controleren. Verhoog opslag of pas archivering aan via compliance- en changeproces.

Na een wijziging controleer je dat audit events blijven binnenkomen, rotatie werkt en retentie aan beleid voldoet. Incidenten rond auditverlies escaleren.

---
id: linux-ssh-log-verbosity-privacy
title: SSH-logniveau afstemmen op diagnose en privacy
category: linux
subcategory: SSH-beveiliging
description: Voorkomt dat extra debuglogging onbedoeld gevoelige authenticatiegegevens verzamelt.
kind: concept
platform: Linux en OpenSSH
difficulty: gevorderd
tech: [OpenSSH, logging, Linux]
tags: [loglevel, ssh, privacy]
status: general
source: OpenSSH sshd_config manual LogLevel | https://man.openbsd.org/sshd_config | general | 2026-12-01
---
## Noodzaak en bewaartermijn

Een hoger SSH-logniveau kan extra diagnose-informatie opleveren maar verhoogt logvolume en mogelijk gevoelige metadata. Begin met bestaande logs en verhoog alleen tijdelijk als de fout niet anders te lokaliseren is.

Laat de beheerder scope, duur, logbestemming, toegang en bewaartermijn vastleggen. Herstel het normale niveau na diagnose en controleer dat de wijziging niet in een permanente drop-in is blijven staan.

OpenSSH-versies kunnen verschillen in detail. Valideer config en test een nieuwe verbinding na wijziging; houd een bestaande sessie open.

---
id: linux-hostname-fqdn-resolver-search
title: FQDN- en search-domaingedrag bij Linux-hosts controleren
category: linux
subcategory: Netwerkbeheer
description: Verklaart waarom een korte hostnaam anders wordt aangevuld dan een volledig domein.
kind: concept
platform: Linux
difficulty: beginner
tech: [Linux, DNS, hostname]
tags: [fqdn, search-domain, resolver]
status: general
source: systemd-resolved manual | https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html | general | 2026-12-01
---
## Search domains begrijpen

Een korte naam kan via een search domain worden aangevuld; een FQDN is explicieter. `hostname -f`, `getent` en `dig` kunnen verschillende resolverlagen gebruiken.

```bash safe
hostnamectl status
resolvectl status
getent hosts servernaam
```

Vergelijk search domains met DHCP, VPN en organisatiebeleid. Een te brede zoeklijst kan interne namen naar ongewenste resolvers sturen of queryvertraging veroorzaken.

Gebruik FQDN's in automation waar naamambiguïteit risico geeft. Wijzig search domains via NetworkManager, networkd of de centrale hostconfiguratie; raak gegenereerde resolv.conf niet handmatig aan.

---
id: linux-process-zombie-parent-restart-risk
title: Parentproces van zombies veilig herstellen
category: linux
subcategory: Procesdiagnose
description: Helpt bepalen of een parent restart zombies opruimt en welke actieve workloads geraakt worden.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, process management]
tags: [zombies, parent-process, recovery]
status: general
source: Linux man-pages project wait | https://man7.org/linux/man-pages/man2/wait.2.html | general | 2026-12-01
---
## Parent en workload beoordelen

Zombies verdwijnen wanneer het parentproces hun exitstatus ophaalt of wanneer de parent eindigt en adoptie plaatsvindt. Bepaal eerst of aantallen groeien en welke applicatie de parent is.

Controleer actieve taken, service owner en restartprocedure. Een parent beëindigen kan lopende requests of jobs verliezen; een restart is geen onschuldige cleanup.

Rapporteer PID, PPID, starttijd en trend aan de applicatie-eigenaar. Na goedgekeurde restart controleer je zombiecount en of het probleem terugkomt. Een structurele fix hoort in de applicatiecode of procesbeheer.

---
id: linux-rsync-partial-transfer-recovery
title: Gedeeltelijk mislukte rsync-overdracht veilig hervatten
category: linux
subcategory: Back-up en herstel
description: Beoordeelt incomplete bestanden en transferstatus voordat een tweede sync wordt gestart.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, rsync, SSH]
tags: [rsync, transfer, recovery]
status: general
source: rsync manual partial options | https://rsync.samba.org/ftp/rsync/rsync.1.html | general | 2026-12-01
---
## Oorzaak en doel valideren

Een onderbroken rsync kan tijdelijke of gedeeltelijke doelbestanden achterlaten, afhankelijk van gebruikte opties. Controleer exitstatus, logs, bron- en doelruimte en netwerkstatus voordat je opnieuw start.

Herhaal met dezelfde bron-doelrichting en gecontroleerde opties. `--partial` of `--partial-dir` kan hervatten versnellen, maar moet passen bij bestandstype en beveiliging; laat partial data niet onbeschermd achter.

Vergelijk na de run bestandsgrootte of checksum en bevestig dat de applicatiebestanden consistent zijn. Verwijder partial data pas na bewijs dat de volledige overdracht succesvol is.

---
id: linux-sudo-timestamp-timeout
title: sudo timestamp timeout volgens beheerrisico beoordelen
category: linux
subcategory: Privilegebeheer
description: Verklaart hoe sudo-caching de herauthenticatie voor opeenvolgende beheertaken beïnvloedt.
kind: concept
platform: Linux
difficulty: gemiddeld
tech: [sudo, Linux, security]
tags: [sudo, authentication, timeout]
status: general
source: sudoers manual timestamp_timeout | https://man7.org/linux/man-pages/man5/sudoers.5.html | general | 2026-12-01
---
## Herauthenticatiebeleid

Sudo kan authenticatie tijdelijk cachen zodat opeenvolgende opdrachten niet telkens om wachtwoord vragen. De geldigheidsduur is een beveiligings- en gebruikskeuze en kan per command context of host verschillen.

Controleer de effectieve sudoers policy via `sudo -l` en de beheerde configuratie. Een sessie die lang openblijft kan privileges beschikbaar houden voor iemand met toegang tot dezelfde account.

Pas timeout niet aan als individuele workaround. Gebruik least privilege, aparte beheerdersaccounts en goedgekeurde sudoers-beheer. Leg uitzonderingen en risico's vast.

---
id: linux-nsswitch-hosts-order
title: NSS hosts-volgorde interpreteren bij afwijkende naamresolutie
category: linux
subcategory: DNS-diagnose
description: Verklaart hoe files, DNS en andere NSS-bronnen de uiteindelijke hostname lookup beïnvloeden.
kind: reference
platform: Linux
difficulty: gemiddeld
tech: [Linux, NSS, DNS]
tags: [nsswitch, hosts, resolver]
status: general
source: Linux man-pages project nsswitch.conf | https://man7.org/linux/man-pages/man5/nsswitch.conf.5.html | general | 2026-12-01
---
## Bronvolgorde lezen

De `hosts:`-regel in `/etc/nsswitch.conf` bepaalt welke naambronnen door libc worden geraadpleegd en in welke volgorde. Acties zoals `[NOTFOUND=return]` kunnen verdere lookup stoppen.

```bash safe
grep '^hosts:' /etc/nsswitch.conf
getent hosts voorbeeld.invalid
```

`dig` vraagt DNS direct en volgt niet dezelfde NSS-keten. Daarom kan `dig` een antwoord tonen terwijl een applicatie een `/etc/hosts`-entry of directorybron gebruikt.

Wijzig NSS-volgorde niet zonder impact op lokale aliases, directoryintegratie en bootgedrag te beoordelen. Test met `getent` en de applicatiecontext.

---
id: linux-local-dns-resolver-listener
title: Lokale resolverlistener en upstreamserver controleren
category: linux
subcategory: DNS-diagnose
description: Bepaalt of queries naar localhost door een lokale cache of proxy worden verwerkt.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, DNS, ss]
tags: [local-resolver, dns, listener]
status: general
source: systemd-resolved service manual | https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html | general | 2026-12-01
---
## Localhost resolver achterhalen

Een `/etc/resolv.conf`-entry naar loopback kan verwijzen naar systemd-resolved, dnsmasq, unbound of een andere lokale service. Controleer eerst de listener en upstreamconfiguratie.

```bash safe admin
cat /etc/resolv.conf
ss -lunp | grep ':53 '
resolvectl status
```

Een lokale cache kan upstreamservers per domein kiezen of resultaten lokaal bewaren. Vergelijk een query via de lokale resolver met een goedgekeurde upstreamserver en noteer TTL.

Stop of herstart geen resolver op afstand zonder consoletoegang; dat kan beheer op hostname onmogelijk maken. Pas configuratie via het beheerde DNS-component toe.

---
id: linux-dnssec-validation-client
title: DNSSEC-validatie op Linux-client onderscheiden van resolverfout
category: linux
subcategory: DNS-diagnose
description: Onderzoekt SERVFAIL bij ondertekende domeinen zonder DNSSEC-validatie uit te schakelen.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [DNSSEC, Linux, dig]
tags: [dnssec, servfail, dns]
status: general
source: BIND 9 DNSSEC documentation | https://bind9.readthedocs.io/en/latest/dnssec.html | general | 2026-12-01
---
## Validatieketen controleren

Een `SERVFAIL` kan een DNSSEC-validatiefout betekenen, maar ook een upstream-, netwerk- of configuratieprobleem. Vergelijk antwoorden via de bedoelde resolver en controleer validatiestatus met een ondersteunde testmethode.

```bash safe
dig voorbeeld.invalid A +dnssec
```

Gebruik geen `+cd`-achtige validation bypass als permanente fix. Als validerend en niet-validerend antwoord verschillen, onderzoek de zone-signatures, DS/DNSKEY-keten en resolverclock met DNSbeheer.

DNSSEC uitschakelen verzwakt authenticiteit voor meer domeinen dan het incidentdoel. Escaleer de zone of resolverbeheerder en bewaar exacte query, resolver, tijdstip en response flags.

---
id: linux-nftables-counter-interpretatie
title: nftables packet counters per regel interpreteren
category: linux
subcategory: Firewallbeheer
description: Gebruikt counters om te zien of verkeer een rule matcht zonder counterstand als volledige packet trace te zien.
kind: command
platform: Linux met nftables
difficulty: gemiddeld
tech: [Linux, nftables]
tags: [nftables, counters, firewall]
status: general
source: nftables manual counter statements | https://netfilter.org/projects/nftables/manpage.html | general | 2026-12-01
---
## Counter snapshot

List counters in de context van chain, hook, priority en policy. Een stijgend counter kan bevestigen dat verkeer een regel raakt, maar nul zegt alleen iets als counters op de relevante regel aanwezig zijn.

```bash safe admin
sudo nft -a list ruleset
```

Leg vóór en na een gecontroleerde test dezelfde counter-output vast. Andere clients kunnen de counter beïnvloeden. Zoek naar handle-nummers als changebeheer een specifieke regel moet aanpassen.

Voer geen `flush ruleset` uit om counters te resetten. Dat verwijdert filtering. Gebruik de beheerde firewallbron en bewaar rollback.

---
id: linux-openvpn-route-push-verify
title: OpenVPN-pushed routes vergelijken met lokale routetabel
category: linux
subcategory: VPN-beheer
description: Controleert of een VPN-server de gewenste routes levert en geen bestaande route overschrijft.
kind: troubleshooting
platform: Linux met OpenVPN
difficulty: gevorderd
tech: [OpenVPN, Linux, routing]
tags: [openvpn, pushed-routes, vpn]
status: general
source: OpenVPN reference manual routing | https://openvpn.net/community-resources/reference-manual-for-openvpn-2-6/ | general | 2026-12-01
---
## Routepush controleren

Na VPN-connect kan een pushed route ontbreken, conflicteren met lokaal subnet of te brede traffic sturen. Vergelijk clientlogs met `ip route` en `ip route get` voor de bedoelde bestemming.

```bash safe
ip route show
ip route get 192.0.2.20
```

Gebruik een echte goedgekeurde interne bestemming. Correlleer push-route, VPN-interface, metric en lokaal LAN. Een route aanwezig betekent nog niet dat server-side firewall of autorisatie het verkeer toestaat.

Wijzig route-advertenties alleen via VPN-beheer. Test toegang tot interne en publieke bestemmingen na change en controleer split-tunnelbeleid.

---
id: linux-wireguard-route-allowedips-conflict
title: WireGuard AllowedIPs-routeconflict herkennen
category: linux
subcategory: VPN-beheer
description: Spoort overlappende prefixen op die verkeer naar de verkeerde peer of interface sturen.
kind: troubleshooting
platform: Linux met WireGuard
difficulty: gevorderd
tech: [WireGuard, Linux, routing]
tags: [allowedips, route-conflict, vpn]
status: general
source: WireGuard quick start documentation | https://www.wireguard.com/quickstart/ | general | 2026-12-01
---
## Overlap controleren

WireGuard gebruikt `AllowedIPs` voor peerselectie en routebeheer door de configuratietool. Overlappende prefixen kunnen een bestemming naar een andere peer sturen dan verwacht.

```bash safe admin
sudo wg show
ip route show table all
ip rule show
```

Vergelijk alle peers, VPNs en lokale subnetten. Gebruik routes die passen bij het ontwerp en controleer of `wg-quick`, NetworkManager of een orchestrator de routes beheert.

Verander niet handmatig één route als de configuratie bij de volgende reconnect wordt overschreven. Pas de bronconfiguratie aan, test per doelprefix en documenteer rollback.

---
id: linux-udev-rule-order-priority
title: Udev-regelvolgorde en bestandsnaam prioriteit beoordelen
category: linux
subcategory: Hardware en kernel
description: Verklaart waarom een latere regel een eerder toegewezen device-eigenschap kan aanpassen.
kind: reference
platform: Linux
difficulty: gevorderd
tech: [Linux, udev]
tags: [udev-rules, ordering, devices]
status: general
source: systemd udev documentation | https://www.freedesktop.org/software/systemd/man/latest/udev.html | general | 2026-12-01
---
## Rule matching analyseren

Udev leest rulebestanden in een gedefinieerde volgorde; naam en directory kunnen beïnvloeden welke assignment later wint. Een lokale custom regel kan daardoor vendorregels overrulen.

Inventariseer alle rules, matchcriteria en de device properties die zij wijzigen. Gebruik `udevadm test` voor de relevante sysfs path wanneer de lokale versie dat ondersteunt; dit is diagnostisch en kan veel output tonen.

Plaats een override volgens distributieconventie en beperk de match tot het specifieke device. Test na reload of replug in een gecontroleerde omgeving. Een brede match kan meerdere apparaten anders laten werken.

---
id: linux-rpm-verify-installed-files
title: RPM-beheerde bestanden controleren met rpm -V
category: linux
subcategory: Pakketbeheer
description: Detecteert gewijzigde of ontbrekende pakketbestanden voordat een handmatige reparatie wordt uitgevoerd.
kind: command
platform: RHEL en RPM-afgeleiden
difficulty: gemiddeld
tech: [RPM, Linux]
tags: [rpm, verify, configuration-drift]
status: general
source: RPM manual verify | https://rpm.org/docs/4.20.x/man/rpm.8 | general | 2026-12-01
---
## Pakketbestandstatus

`rpm -V` vergelijkt geïnstalleerde bestanden met pakketmetadata en toont verschillen. Configuratiebestanden kunnen bewust afwijken; een verschil is een signaal om te onderzoeken, geen automatische fout.

```bash safe
rpm -V pakketnaam
```

Vergelijk output met configuration management, package changelog en lokale wijzigingen. Bewaar een kopie van configuratie voordat je een bestand herstelt. Een reinstall kan lokale wijzigingen overschrijven.

Gebruik de package manager en changeproces voor herstel. Na correctie controleer je servicegedrag en verifieer je opnieuw.

---
id: linux-debian-dpkg-verify-file
title: dpkg-bestandschecksums en gewijzigde configuratie beoordelen
category: linux
subcategory: Pakketbeheer
description: Controleert pakketbestanden en dpkg-configuratiestatus bij onverwachte wijzigingen.
kind: command
platform: Debian en Ubuntu
difficulty: gemiddeld
tech: [dpkg, Linux]
tags: [dpkg, checksum, configuration-drift]
status: general
source: Debian dpkg-query manual | https://manpages.debian.org/dpkg-query | general | 2026-12-01
---
## Bestandstoestand nagaan

Een pakketbestand kan na installatie aangepast, vervangen of verwijderd zijn. Raadpleeg de pakketstatus en beschikbare checksuminformatie voordat je een repair uitvoert.

```bash safe
dpkg -V pakketnaam
dpkg-query -W -f='${Status} ${Version}\n' pakketnaam
```

De verificatie kan beperkte checksumgegevens hebben en configuratiebestanden anders behandelen. Vergelijk met de configuration management bron en back-up.

Een reinstall kan lokale instellingen overschrijven. Maak een goedgekeurde kopie en beoordeel package prompts voordat je herstel toepast. Test de service na wijziging.

---
id: linux-kernel-package-running-version
title: Actieve kernel vergelijken met geïnstalleerde kernelpakketten
category: linux
subcategory: Patchbeheer
description: Verklaart waarom een host na kernelupdate nog de oude kernel draait.
kind: troubleshooting
platform: Linux
difficulty: beginner
tech: [Linux, kernel, package management]
tags: [kernel-update, reboot, patching]
status: general
source: Linux kernel admin guide | https://docs.kernel.org/admin-guide/README.html | general | 2026-12-01
---
## Running en installed

`uname -r` toont de actieve kernel; package manager toont geïnstalleerde kernels. Na installatie van een nieuwe kernel blijft de oude doorgaans actief totdat de host opnieuw is opgestart.

```bash safe
uname -r
dpkg -l 'linux-image*'
rpm -qa 'kernel*'
```

Pakketnamen verschillen per distributie. Controleer bootloader default, rebootstatus, kernelcompatibiliteit en changeplan voordat je herstart.

Verwijder de vorige kernel niet voordat een nieuwe boot en essentiële drivers zijn gevalideerd. Houd een bekende herstelkernel beschikbaar volgens patchbeleid.

---
id: linux-security-updates-reboot-required
title: Rebootvereiste na Linux-beveiligingsupdates beoordelen
category: linux
subcategory: Patchbeheer
description: Controleert of updates alleen geïnstalleerd zijn of ook in de actieve kernel en processen zijn geladen.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, patch management]
tags: [security-updates, reboot, patching]
status: general
source: Ubuntu reboot required documentation | https://ubuntu.com/server/docs/reboot-required | general | 2026-12-01
---
## Actieve toestand controleren

Een package update kan een nieuwe kernel of libraries installeren terwijl processen nog de oude code gebruiken. Controleer distributiesignalen voor reboot, actieve kernel en services die restart nodig hebben.

Gebruik de changeprocedure om impact, afhankelijkheden en onderhoudsvenster te bepalen. Een rebootmarker alleen vertelt niet welke dienstverlening geraakt wordt. Live patching kan van toepassing zijn, maar heeft eigen status- en dekkingseisen.

Na reboot controleer je kernelversie, servicegezondheid, monitoring en patchrapportage. Bewaar de vorige kernel en rollbackroute volgens beleid.

---
id: linux-systemd-reboot-reason-log
title: Rebootreden reconstrueren uit shutdown- en bootlogs
category: linux
subcategory: Bootdiagnose
description: Correlleert systemd-journal en externe beheerplatformevents om een reboot te verklaren.
kind: troubleshooting
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, journalctl, Linux]
tags: [reboot, shutdown, audit]
status: general
source: journalctl manual | https://www.freedesktop.org/software/systemd/man/latest/journalctl.html | general | 2026-12-01
---
## Reboot event tijdlijn

Gebruik `journalctl --list-boots` en de laatste regels van de vorige boot om te zoeken naar gecontroleerde shutdown, kernelpanic of abrupt logeinde.

```bash safe admin
journalctl --list-boots
journalctl -b -1 -e --no-pager
```

Een abrupt einde kan stroomverlies, hypervisor reset of kernelhang betekenen, maar bewijst geen specifieke oorzaak. Correleer met BMC, cloud/hypervisor audit, monitoring en change logs.

Leg tijdstempels in UTC vast en bewaar relevante logs. Controleer of persistent journaling beschikbaar is voordat je de volgende reboot afwacht.

---
id: linux-cpu-frequency-throttling
title: CPU-frequentieschaling en thermische throttling onderzoeken
category: linux
subcategory: Prestatieanalyse
description: Onderscheidt schedulerdruk van frequentiebeperking door governor, energiebeleid of temperatuur.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, CPU, thermal]
tags: [frequency, throttling, temperature]
status: general
source: Linux kernel CPU frequency scaling documentation | https://docs.kernel.org/admin-guide/pm/cpufreq.html | general | 2026-12-01
---
## Frequentie en temperatuur

Een host kan lage throughput hebben terwijl CPU utilization niet hoog lijkt door frequentiebeleid, thermal throttling of virtuele CPU-steal. Controleer beschikbare cpufreq- en thermische metrics.

Vergelijk met firmware/BMC-telemetrie en hypervisor CPU-ready/steal metrics. Tooling en sysfs-paden verschillen per hardware en kernel. Een guest ziet niet altijd fysieke temperatuur.

Wijzig governor of power policy niet zonder platformbeheer. Thermische throttling kan hardware beschermen; verhoogde fan/airflow- of capacity-acties horen bij datacenterbeheer. Meet workload voor en na.

---
id: linux-load-average-cpu-count-context
title: Load average interpreteren in verhouding tot CPU-capaciteit
category: linux
subcategory: Prestatieanalyse
description: Voorkomt dat load average zonder CPU-aantal en I/O-wachttijd verkeerd als CPU-gebruik wordt gelezen.
kind: concept
platform: Linux
difficulty: beginner
tech: [Linux, uptime, performance]
tags: [load-average, cpu, iowait]
status: general
source: Linux man-pages project proc_loadavg | https://man7.org/linux/man-pages/man5/proc_loadavg.5.html | general | 2026-12-01
---
## Load in context

Load average telt runnable taken en taken in ononderbreekbare slaap, vaak door I/O. De waarde is niet hetzelfde als CPU-percent en moet worden vergeleken met toegewezen CPU-capaciteit en trends.

```bash safe
uptime
nproc
vmstat 1 5
```

Een load boven het CPU-aantal kan wijzen op wachtrijen, maar I/O, cgroups en hypervisor scheduling beïnvloeden interpretatie. Bekijk ook run queue, iowait, PSI, disk latency en application response time.

Gebruik één meetinterval niet als capaciteitsbesluit. Vergelijk pieken en normale belasting met service-level doelen.

---
id: linux-io-scheduler-device-inspect
title: Blockdevice-I/O-scheduler inventariseren zonder instelling te wijzigen
category: linux
subcategory: Opslagbeheer
description: Legt vast welke scheduler beschikbaar en actief is voor een blockdevice.
kind: command
platform: Linux
difficulty: gevorderd
tech: [Linux, block devices, I/O]
tags: [io-scheduler, storage, performance]
status: general
source: Linux kernel block documentation | https://docs.kernel.org/block/index.html | general | 2026-12-01
---
## Huidige scheduler uitlezen

De I/O-scheduler en queue-instellingen kunnen per device en kernel verschillen. Inventariseer ze bij latency-analyse, maar wijzig geen scheduler op basis van een algemene tuninggids.

```bash safe
cat /sys/block/sdX/queue/scheduler
lsblk -o NAME,TYPE,ROTA,SCHED
```

Vervang het device zorgvuldig. Virtuele disks en moderne NVMe-opslag gedragen zich anders dan draaiende disks. De hypervisor of array kan de echte queue beheren.

Verifieer workload, device stack en vendor guidance. Test wijzigingen in een niet-productieomgeving met vergelijkbare I/O en rollback. Monitor latency en throughput tegelijk.

---
id: linux-mdraid-array-detail
title: mdadm RAID-arraydetails vastleggen vóór onderhoud
category: linux
subcategory: Opslagbeheer
description: Verzamelt arraystatus, leden en event count om een geplande diskvervanging veilig voor te bereiden.
kind: command
platform: Linux met mdadm
difficulty: gemiddeld
tech: [Linux, mdadm, RAID]
tags: [mdadm, array, disk-replacement]
status: general
source: mdadm manual | https://man7.org/linux/man-pages/man8/mdadm.8.html | general | 2026-12-01
---
## Arraystatus vastleggen

Voordat een RAID-lid wordt vervangen, leg de arraystatus, level, actieve devices en eventuele rebuild vast.

```bash safe admin
cat /proc/mdstat
sudo mdadm --detail /dev/md0
lsblk -o NAME,SIZE,TYPE,SERIAL
```

Controleer serienummer en fysieke bay met beheerconsole; deviceletters alleen zijn onvoldoende. Begin geen tweede rebuild terwijl de array al degraded is zonder impactanalyse.

Volg de platformprocedure voor fail, remove, replace en resync. Monitor voortgang en applicatiebelasting. Bevestig na herstel dat array clean is en back-upstatus actueel blijft.

---
id: linux-lvm-pv-vg-free-space
title: LVM-vrije ruimte op PV, VG en LV onderscheiden
category: linux
subcategory: Opslagbeheer
description: Voorkomt verwarring tussen ongebruikte extents in een volume group en vrije ruimte in een filesystem.
kind: command
platform: Linux met LVM
difficulty: beginner
tech: [Linux, LVM]
tags: [lvm, capacity, filesystem]
status: general
source: LVM2 command reference | https://man7.org/linux/man-pages/man8/lvs.8.html | general | 2026-12-01
---
## Drie lagen bekijken

LVM-vrije extents in een VG zijn geen vrije blocks in een filesystem. Bekijk PV, VG, LV en filesystem apart voordat je uitbreiding of opruiming plant.

```bash safe admin
pvs
vgs
lvs -a -o +devices
df -hT
```

Een thin pool kan eigen data- en metadata-capaciteit hebben. Controleer die apart en bewaak thresholds. Een LV resize kan data-impact hebben als device of filesystemtype verkeerd wordt gekozen.

Plan uitbreiding met back-up, juiste filesystemcommando's en rollback. Verifieer na elke laag dat het verwachte device en mountpoint zijn aangepast.

---
id: linux-lvm-thin-pool-capacity
title: Thin-pool data- en metadatacapaciteit in LVM monitoren
category: linux
subcategory: Opslagbeheer
description: Waarschuwt dat een volle thin pool meerdere logical volumes tegelijk kan beïnvloeden.
kind: troubleshooting
platform: Linux met LVM thin provisioning
difficulty: gevorderd
tech: [Linux, LVM, thin provisioning]
tags: [thin-pool, metadata, capacity]
status: general
source: LVM2 lvs manual | https://man7.org/linux/man-pages/man8/lvs.8.html | general | 2026-12-01
---
## Poolstatus monitoren

Thin logical volumes kunnen samen meer virtuele capaciteit presenteren dan fysiek is gereserveerd. De thin pool heeft data- en metadata-ruimte; als die vol raakt, kunnen writes falen voor meerdere volumes.

```bash safe admin
lvs -a -o lv_name,vg_name,lv_size,data_percent,metadata_percent,lv_attr
```

Controleer alarmgrenzen en automatische uitbreiding volgens platformbeleid. Een hoge `Data%` of `Meta%` vraagt om actie vóór 100 procent. Verwijder geen thin volumes zonder mapping van consumers en snapshots.

Capaciteitsuitbreiding vereist voldoende VG-ruimte en correcte poolconfiguratie. Coördineer met storagebeheer en monitor na wijziging.

---
id: linux-nvme-smart-log
title: NVMe-controllergezondheid en error-log uitlezen
category: linux
subcategory: Opslagdiagnose
description: Legt NVMe-health, temperature en error-log vast voor een storage-escalatie.
kind: command
platform: Linux met NVMe
difficulty: gemiddeld
tech: [Linux, NVMe, nvme-cli]
tags: [nvme, health, storage]
status: general
source: nvme-cli documentation | https://github.com/linux-nvme/nvme-cli | general | 2026-12-01
---
## Controllergegevens verzamelen

NVMe health data kan helpen bij media errors, temperatuur of endurance-vragen. Gebruik de juiste controller en namespace-identiteit; namen kunnen veranderen na reboot.

```bash safe admin
sudo nvme list
sudo nvme smart-log /dev/nvme0
sudo nvme error-log /dev/nvme0
```

Toolversie en controller ondersteunen verschillende velden. Vergelijk met leverancier- en platformalerts; één health value is geen garantie voor toekomstige betrouwbaarheid.

Bij critical warnings of groeiende errors: bescherm data en escaleer naar storagebeheer. Voer geen firmwareupdate of device-reset uit zonder change- en herstelplan.

---
id: linux-zram-status-beoordelen
title: zram-gebruik en compressieratio bij geheugenproblemen beoordelen
category: linux
subcategory: Geheugenbeheer
description: Onderscheidt gecomprimeerde RAM-swap van disk swap bij capaciteitsdiagnose.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, zram, memory]
tags: [zram, swap, performance]
status: general
source: Linux kernel zram documentation | https://docs.kernel.org/admin-guide/blockdev/zram.html | general | 2026-12-01
---
## zram-status lezen

zram gebruikt gecomprimeerd geheugen als blockdevice en kan als swap zijn ingesteld. Het is niet hetzelfde als disk swap en gebruikt CPU voor compressie.

```bash safe
swapon --show
zramctl
cat /sys/block/zram0/mm_stat
```

Controleer of de distributie zram beheert via een generator of service. Lees metrics volgens de kernel- en toolversie; velden kunnen verschillen.

Beoordeel memory pressure, compressieratio, CPU-belasting en OOM-events samen. Wijzig grootte of algoritme niet zonder workloadmeting.

---
id: linux-usb-storage-mount-policy
title: USB-opslagmount en automountbeleid controleren
category: linux
subcategory: Beveiliging
description: Inventariseert hoe verwijderbare media automatisch worden gemount en welke gebruiker toegang krijgt.
kind: reference
platform: Linux
difficulty: gemiddeld
tech: [Linux, udisks, mount]
tags: [usb, removable-media, policy]
status: general
source: udisks documentation | https://storaged.org/doc/udisks2-api/latest/ | general | 2026-12-01
---
## Automount en toegang

Desktop- en serverinstallaties kunnen verschillende regels voor removable media gebruiken. Controleer welke service het device detecteert, waar het wordt gemount en welke rechten gelden.

```bash safe
lsblk -f
findmnt
systemctl status udisks2
```

Op servers kan auto-mounting ongewenst zijn; op beheerde endpoints kan het door securitybeleid worden beperkt of versleuteling vereisen. Controleer endpoint baseline en data-classificatie.

Mount onbekende media niet automatisch met verhoogde privileges. Gebruik een geïsoleerde, malware-gecontroleerde procedure en ontkoppel veilig na gebruik.

---
id: linux-backup-consistency-filesystem-freeze
title: Filesystem-consistentie tijdens back-upvenster beoordelen
category: linux
subcategory: Back-up en herstel
description: Legt uit wanneer een applicatiequiesce of filesystem freeze nodig is voor een consistente snapshot.
kind: concept
platform: Linux
difficulty: gevorderd
tech: [Linux, backups, filesystems]
tags: [snapshot, consistency, backup]
status: general
source: Linux kernel filesystem documentation | https://docs.kernel.org/filesystems/ | general | 2026-12-01
---
## Consistentiegrens kiezen

Een block-level snapshot tijdens writes kan crash-consistent zijn maar niet noodzakelijk applicatieconsistent. Databases en stateful services hebben vaak een quiesce- of native backupmethode nodig.

Bespreek met applicatie-eigenaar en backupplatform hoe writes worden geflusht, journaled of tijdelijk gepauzeerd. Een filesystem freeze blokkeert writes en kan bij een fout service-impact veroorzaken.

Test restore, niet alleen backup completion. Verifieer database recovery, bestanden, service startup en RPO/RTO. Gebruik freeze alleen volgens platformprocedure met timeout en gegarandeerde thaw/rollback.

---
id: linux-restore-test-checksum-manifest
title: Restorebestand met checksums en bronmanifest valideren
category: linux
subcategory: Back-up en herstel
description: Vergelijkt herstelde bestanden met een vertrouwd manifest en documenteert beperkingen van checksums.
kind: procedure
platform: Linux
difficulty: beginner
tech: [Linux, sha256sum, backup]
tags: [restore, checksum, validation]
status: general
source: GNU Coreutils manual sha2 utilities | https://www.gnu.org/software/coreutils/manual/html_node/sha2-utilities.html | general | 2026-12-01
---
## Restore vergelijken

Gebruik een vertrouwd manifest om herstelde bestanden te vergelijken met de vastgelegde checksums. Bewaar manifest en backupversie samen in een gecontroleerde catalogus.

```bash safe
sha256sum -c SHA256SUMS
```

Een checksum bevestigt bytes, niet applicatieconsistentie, ACL's, eigenaar, SELinux-labels of volledigheid van businessdata. Controleer die aspecten afzonderlijk.

Test een representatieve restore in een geïsoleerde omgeving en laat de service-eigenaar de gegevens accepteren. Bewaar output en herstelpunt in het runbook.

---
id: linux-permission-default-acl-inheritance
title: Default ACL-inheritance op directories controleren
category: linux
subcategory: Rechtenbeheer
description: Verklaart waarom nieuw aangemaakte bestanden ACL-rechten erven van een bovenliggende map.
kind: reference
platform: Linux
difficulty: gemiddeld
tech: [Linux, ACL]
tags: [default-acl, inheritance, permissions]
status: general
source: Linux man-pages project acl | https://man7.org/linux/man-pages/man5/acl.5.html | general | 2026-12-01
---
## Directorybeleid bekijken

Een default ACL op een directory kan de basisrechten van nieuw aangemaakte children beïnvloeden. Hierdoor kan de uiteindelijke toegang afwijken van wat `umask` alleen suggereert.

```bash safe
getfacl -p /srv/share
```

Controleer de ACL-mask, eigenaar en de applicatie die de bestanden maakt. Bestaande bestanden krijgen niet automatisch dezelfde ACL wanneer een default ACL wordt toegevoegd.

Pas inheritance gericht toe en test nieuwe bestanden als verschillende gebruikers. Een brede default ACL kan gevoelige data toegankelijk maken; volg data-classificatie en least privilege.

---
id: linux-filesystem-quota-user-group
title: User- en groupquota op Linux controleren
category: linux
subcategory: Opslagbeheer
description: Onderscheidt een quotaoverschrijding van een volle filesystemcapaciteit.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, quotas]
tags: [quota, disk, user-management]
status: general
source: Linux man-pages project quota | https://man7.org/linux/man-pages/man1/quota.1.html | general | 2026-12-01
---
## Quota en filesystem meten

Een gebruiker kan geen data meer schrijven terwijl `df` vrije ruimte toont doordat een user-, group- of projectquota is bereikt. Controleer quota naast filesystembytes en inodes.

```bash safe
quota -s gebruiker
df -hT /home
df -ih /home
```

Quota-tooling en projectquota verschillen per filesystem. Controleer of accounting en enforcement actief zijn en welke mountopties gelden.

Verhoog quota alleen op basis van eigenaar, capaciteit en retentie. Een hogere limiet kan een gedeelde filesystem vullen. Identificeer onnodige data volgens bewaarbeleid voordat je opruimt.

---
id: linux-temp-storage-tmpfs-capacity
title: tmpfs-capaciteit en geheugendruk voor tijdelijke data beoordelen
category: linux
subcategory: Opslagbeheer
description: Verklaart dat tmpfs-gebruik uit RAM en mogelijk swap komt in plaats van een aparte disk.
kind: concept
platform: Linux
difficulty: gemiddeld
tech: [Linux, tmpfs, memory]
tags: [tmpfs, capacity, memory]
status: general
source: Linux kernel tmpfs documentation | https://docs.kernel.org/filesystems/tmpfs.html | general | 2026-12-01
---
## Mountlimiet begrijpen

tmpfs bewaart inhoud in virtueel geheugen en kan bij druk naar swap gaan. De beschikbare ruimte en limiet zijn daarom anders dan een disk filesystem.

```bash safe
findmnt -t tmpfs
df -hT /run
free -h
```

Een grote tmpfs kan memory pressure of OOM veroorzaken. Controleer mountopties, workload, cgroups en cleanupbeleid. Gevoelige data in tmpfs kan alsnog in swap terechtkomen tenzij platformbeleid anders regelt.

Wijzig tmpfs-size alleen met RAM-capaciteit, swap en piekbelasting in beeld. Monitor na aanpassing zowel filesystemgebruik als memory pressure.

---
id: linux-docker-volume-backup-consistency
title: Docker-volume-back-up met containerconsistentie plannen
category: linux
subcategory: Containerbeheer
description: Bepaalt hoe writes worden gestopt of gequiesced voordat volumegegevens worden gekopieerd.
kind: procedure
platform: Linux met Docker Engine
difficulty: gemiddeld
tech: [Docker, backups, Linux]
tags: [docker-volume, backup, consistency]
status: general
source: Docker volumes documentation | https://docs.docker.com/engine/storage/volumes/ | general | 2026-12-01
---
## Volume en applicatie afstemmen

Een filesystemkopie van een actief volume kan inconsistent zijn als de applicatie tijdens de backup schrijft. Bepaal of de applicatie een native backup, checkpoint of gecontroleerde pause nodig heeft.

Identificeer volume, container, data-eigenaar en herstelprocedure. Kopieer niet de interne Docker storage-directory rechtstreeks terwijl de daemon actief is; gebruik een beheerde backupmethode.

Na backup voer je een restoretest uit met passende UID/GID, permissies en labels. Laat de applicatie-eigenaar gegevensintegriteit bevestigen en documenteer RPO/RTO.

---
id: linux-locale-utf8-python-process
title: Locale- en encodinginstellingen van Python-service vergelijken
category: linux
subcategory: Applicatiediagnose
description: Onderzoekt waarom een Python-proces tekst anders decodeert dan een interactieve shell.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, Python, locale]
tags: [python, utf8, environment]
status: general
source: Python locale documentation | https://docs.python.org/3/library/locale.html | general | 2026-12-01
---
## Serviceomgeving inspecteren

Python-processen kunnen andere locale- en encodingdefaults krijgen onder systemd, cron of containers. Vergelijk `LANG`, `LC_ALL`, de runtime encoding en applicatielogs.

```bash safe
locale
python3 -c 'import locale,sys; print(locale.getpreferredencoding(False)); print(sys.stdout.encoding)'
```

Gebruik vaste machineformaten waar data wordt gedeeld tussen systemen. Stel geen globale `LC_ALL` in zonder gevolgen voor datum, sortering en numerieke parsing te beoordelen.

Test met representative non-ASCII input en output. Redigeer persoonsgegevens en voorkom dat conversion de originele data overschrijft zonder backup.

---
id: linux-python-venv-permissions
title: Python virtualenv-eigenaarschap en uitvoerrechten controleren
category: linux
subcategory: Applicatiebeheer
description: Spoort permissionproblemen op wanneer een service een virtualenv niet kan activeren of gebruiken.
kind: troubleshooting
platform: Linux
difficulty: beginner
tech: [Linux, Python, virtualenv]
tags: [venv, python, permissions]
status: general
source: Python venv documentation | https://docs.python.org/3/library/venv.html | general | 2026-12-01
---
## Omgeving en account checken

Een virtualenv hoort doorgaans aan een specifieke applicatieversie en gebruiker. Controleer interpreterpad, eigenaarschap en of de service dezelfde environment gebruikt als de deployment.

```bash safe
stat -c '%U:%G %a %n' /opt/app/venv/bin/python
/opt/app/venv/bin/python --version
```

Virtualenvs kunnen absolute interpreterpaden bevatten en zijn niet altijd verplaatsbaar. Rebuild ze via deployment automation in plaats van bestanden willekeurig te kopiëren.

Wijzig geen rechten naar world-writable. Test import, service startup en package lockfile onder de serviceaccount.

---
id: linux-python-pip-installed-package-origin
title: Python-packagebron en omgeving met pip inspecteren
category: linux
subcategory: Applicatiebeheer
description: Onderscheidt systeempackages en virtualenv-installaties bij ontbrekende modulefouten.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, Python, pip]
tags: [pip, packages, virtualenv]
status: general
source: pip user guide | https://pip.pypa.io/en/stable/user_guide/ | general | 2026-12-01
---
## Juiste interpreter controleren

Een module kan geïnstalleerd zijn in een andere Python dan de service gebruikt. Controleer interpreter en pip als paar.

```bash safe
python3 -m pip --version
python3 -m pip list
```

Gebruik waar mogelijk een virtualenv en lockfile. Installeer niet willekeurig met `sudo pip` in de systeempakketomgeving; dat kan package ownership en security updates verstoren.

Vergelijk de service-unit `ExecStart`, working directory en environment met de interactieve test. Herbouw dependency sets reproduceerbaar en test in staging.

---
id: linux-ansible-check-mode-review
title: Ansible-check mode beoordelen als wijzigingspreview
category: linux
subcategory: Configuratiebeheer
description: Gebruikt check mode als beperkte preview en benadrukt dat modules verschillen in ondersteuning.
kind: procedure
platform: Linux beheer met Ansible
difficulty: gemiddeld
tech: [Ansible, Linux]
tags: [ansible, check-mode, change-management]
status: general
source: Ansible check mode documentation | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_checkmode.html | general | 2026-12-01
---
## Preview en diff beoordelen

Ansible check mode kan een playbook uitvoeren zonder wijzigingen voor modules die check mode ondersteunen. Niet elke module of externe API kan de uiteindelijke wijziging betrouwbaar voorspellen.

```bash safe
ansible-playbook site.yml --check --diff --limit hostgroep
```

Beperk de targetset en controleer output, handlers, facts en taken die bewust muteren. Diff-uitvoer kan secrets of configuratie bevatten; gebruik `no_log` waar nodig en deel output beperkt.

Check mode is geen volledige rollback of stagingtest. Voer productiechanges uit na review, backup en goedgekeurd changevenster.

---
id: linux-ansible-inventory-hostvars-check
title: Ansible-inventory en hostvars valideren vóór uitvoering
category: linux
subcategory: Configuratiebeheer
description: Voorkomt dat een playbook op de verkeerde hosts of met onjuiste variabelen wordt uitgevoerd.
kind: command
platform: Linux beheer met Ansible
difficulty: beginner
tech: [Ansible, Linux]
tags: [inventory, hostvars, automation]
status: general
source: Ansible inventory guide | https://docs.ansible.com/ansible/latest/inventory_guide/intro_inventory.html | general | 2026-12-01
---
## Targetselectie bevestigen

Voor een playbookrun controleer je welke hosts door inventory, groups en `--limit` worden geselecteerd. Een verkeerd samengestelde groep kan de impact veel groter maken dan bedoeld.

```bash safe
ansible-inventory --graph
ansible-inventory --host server.example
```

Filter secrets uit hostvars-output. Vergelijk hostnamen met changeaanvraag en environment. Een dynamische inventory kan tijdens de run veranderen; leg de geselecteerde hosts vast.

Start eerst met een beperkte testhost en gebruik check mode waar de modules dat ondersteunen. Controleer daarna de diff en uitvoering per batch.

---
id: linux-ansible-privilege-escalation
title: Ansible become-privilege en serviceaccount controleren
category: linux
subcategory: Configuratiebeheer
description: Beperkt welke beheeracties elevated privileges gebruiken en helpt become-fouten diagnosticeren.
kind: reference
platform: Linux beheer met Ansible
difficulty: gemiddeld
tech: [Ansible, Linux, sudo]
tags: [become, privilege, automation]
status: general
source: Ansible privilege escalation documentation | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_privilege_escalation.html | general | 2026-12-01
---
## Escalatie in scope

Ansible kan met `become` taken onder een ander account uitvoeren. Gebruik privilege escalation alleen voor taken die dat nodig hebben en houd de verbindingaccount least-privileged.

Controleer play-, task- en inventory-level `become`-instellingen en welke sudo policy geldt. Een globale `become: true` kan onbedoeld alle taken als root uitvoeren.

Secrets voor become-wachtwoorden horen in een goedgekeurde vault. Log geen credentials. Test rechten op een beperkte hostgroep en review de uiteindelijke wijzigingsdiff.

---
id: linux-ansible-handler-notification
title: Ansible-handlergedrag controleren bij configuratiewijzigingen
category: linux
subcategory: Configuratiebeheer
description: Voorkomt onnodige service-restarts en bevestigt dat gewijzigde configuratie wordt geactiveerd.
kind: troubleshooting
platform: Linux beheer met Ansible
difficulty: gemiddeld
tech: [Ansible, systemd]
tags: [handlers, restart, configuration]
status: general
source: Ansible handlers documentation | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_handlers.html | general | 2026-12-01
---
## Handlerketen nalopen

Handlers draaien doorgaans wanneer een taak `changed` meldt en een passende notification stuurt. Een handler die niet draait kan betekenen dat de file gelijk was, de taak geen change meldde of de handlernaam mismatcht.

Controleer play output, task name, `notify`, handler scope en eventuele `listen`-topics. `--force-handlers` kan handlers ook na fouten forceren en verandert herstelgedrag; gebruik dat bewust.

Een service restart kan gebruikersimpact hebben. Test idempotentie en wijzigingsdetectie in staging. Verifieer na uitvoering de config en service health.

---
id: linux-ansible-failed-hosts-summary
title: Ansible failed-hosts samenvatting en unreachable onderscheiden
category: linux
subcategory: Configuratiebeheer
description: Maakt onderscheid tussen taakfouten, verbindingsproblemen en hosts die zijn overgeslagen.
kind: troubleshooting
platform: Linux beheer met Ansible
difficulty: beginner
tech: [Ansible, Linux, SSH]
tags: [ansible, unreachable, failures]
status: general
source: Ansible error handling documentation | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_error_handling.html | general | 2026-12-01
---
## Resultaten classificeren

`failed`, `unreachable` en `skipped` betekenen verschillende dingen. Behandel een SSH-timeout niet als applicatieconfiguratiefout en herhaal niet blind een taak die al gedeeltelijk is uitgevoerd.

Bekijk recap, host, task, stdout/stderr en exitstatus. Controleer verbinding, privilege escalation, interpreter en prerequisites. Filter secretwaarden voordat logs gedeeld worden.

Gebruik `ignore_errors` of `ignore_unreachable` niet om een rode run groen te maken zonder herstelplan. Herstart een run met beperkte hosts nadat de oorzaak is verholpen en beoordeel idempotentie.

---
id: linux-configuration-drift-git
title: Configuratiedrift in beheerde Linux-bestanden vaststellen
category: linux
subcategory: Configuratiebeheer
description: Vergelijkt actuele configuratie met de goedgekeurde bron zonder verschillen direct terug te zetten.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, Git, configuration management]
tags: [drift, git, baseline]
status: general
source: Ansible configuration management documentation | https://docs.ansible.com/ansible/latest/index.html | general | 2026-12-01
---
## Verschillen eerst begrijpen

Vergelijk hostconfiguratie met Git of configuration management status. Een drift kan een ongeautoriseerde wijziging zijn, maar ook een goedgekeurde hotfix die nog niet is vastgelegd.

Gebruik diff-tools om paden, mode, owner en inhoud te vergelijken. Redigeer secrets en machine-specifieke waarden. Identificeer change-eigenaar en tijdstip voordat je een gewenste state opnieuw toepast.

Herstel de bron of host via het changeproces, niet met een blinde overwrite. Test serviceimpact en registreer de nieuwe baseline.

---
id: linux-git-config-secret-scan
title: Secrets in Linux-configuratierepository voorkomen
category: linux
subcategory: Beveiliging
description: Beschrijft veilige opslag van hostconfiguratie en herstel wanneer een credential in Git terechtkomt.
kind: procedure
platform: Linux beheer
difficulty: gemiddeld
tech: [Git, secrets, Linux]
tags: [git, secrets, configuration]
status: general
source: GitHub secret scanning documentation | https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning | general | 2026-12-01
---
## Preventie en response

Bewaar tokens, wachtwoorden, private keys en volledige secrets niet in een gewone configuratierepository. Gebruik encrypted secrets of een secretsmanager en beperk repositorytoegang.

Scan vóór commit en controleer history in CI. Een secret verwijderen in de nieuwste commit trekt eerdere kopieën niet in; bij blootstelling roteer of revoke het credential direct volgens incidentbeleid.

Controleer forks, artifacts, CI logs, clones en backups die de waarde kunnen bevatten. Herwerk history alleen volgens repository- en auditprocedures nadat de secret ongeldig is gemaakt.

---
id: linux-package-update-maintenance-window
title: Linux-pakketupdates in onderhoudsvenster voorbereiden
category: linux
subcategory: Patchbeheer
description: Inventariseert updates, service-impact, rebootvereiste en rollback voordat pakketten worden aangepast.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, package management]
tags: [patching, maintenance, rollback]
status: general
source: Ubuntu server update documentation | https://ubuntu.com/server/docs/package-management | general | 2026-12-01
---
## Voorbereiding

Controleer repositorybron, beschikbare updates, changelog, afhankelijkheden en bekende regressies. Leg backup, monitoring, service-eigenaar en rollbackroute vast.

Update eerst een testgroep of staginghost met dezelfde configuratie. Bepaal of kernel- of libraryupdates een reboot of service restart vereisen en plan die apart.

Na uitvoering verifieer je package status, actieve kernel, security scanner en service health. Een succesvolle package manager exitcode is geen applicatieacceptatie. Sluit het change pas na monitoringperiode en eigenaarbevestiging.

---
id: linux-apt-unattended-upgrades-log
title: unattended-upgrades-logs en rebootgedrag controleren
category: linux
subcategory: Patchbeheer
description: Controleert automatisch toegepaste updates en geplande rebootpolicy op Debian- en Ubuntu-systemen.
kind: troubleshooting
platform: Debian en Ubuntu
difficulty: gemiddeld
tech: [APT, unattended-upgrades, Linux]
tags: [automatic-updates, logs, reboot]
status: general
source: Ubuntu unattended-upgrades documentation | https://ubuntu.com/server/docs/how-to/software/automatic-updates | general | 2026-12-01
---
## Automatische updatehistorie

Automatische updates kunnen securitypackages installeren volgens unattended-upgrades-configuratie. Controleer welke origins zijn toegestaan, logs en of een rebootrequired-marker is ontstaan.

```bash safe admin
systemctl status unattended-upgrades
less /var/log/unattended-upgrades/unattended-upgrades.log
```

Een automatische installatie betekent niet dat de applicatie al herstart is of dat een reboot is uitgevoerd. Vergelijk package logs, service restart en actieve kernel.

Pas origins, rebootgedrag en maintenance windows via baselinebeheer aan. Test dat updates en rapportage overeenkomen met changebeleid.

---
id: linux-security-hardening-audit-baseline
title: Linux-hardeningbaseline als compliance-audit vastleggen
category: linux
subcategory: Beveiligingsbeheer
description: Structureert controle van configuratie, patching, accounts, services en logging zonder blind scripts toe te passen.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, security, audit]
tags: [hardening, audit, baseline]
status: general
source: CIS Benchmarks official resource | https://www.cisecurity.org/cis-benchmarks | general | 2026-12-01
---
## Auditvelden

Leg per controle vast: host en distributierelease, baseline-versie, controledatum, waarneming, verwachte waarde, afwijking, risico, eigenaar en herstelreferentie.

Controleer ten minste accounts en SSH, sudo, firewall, time sync, updates, onnodige services, auditlogging, schijfencryptie, permissies, backup en centrale monitoring. Scheid technische bevindingen van beleidsuitzonderingen.

Voer CIS- of leveranciersscripts niet rechtstreeks op productie uit zonder inhoudsreview. Baselines kunnen conflicteren met applicatievereisten. Registreer uitzonderingen met reden, risicohouder en herbeoordelingsdatum.

---
id: linux-security-update-exception-record
title: Uitzondering voor uitgestelde Linux-securityupdate documenteren
category: linux
subcategory: Beveiligingsbeheer
description: Maakt een tijdelijke patchuitzondering traceerbaar met eigenaar, compensatiemaatregel en einddatum.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, patch management, risk]
tags: [exception, security-update, governance]
status: general
source: Ubuntu security notices documentation | https://ubuntu.com/security/notices | general | 2026-12-01
---
## Uitzondering vastleggen

Registreer hostgroep, pakket/CVE, severity, blootstelling, reden van uitstel, service-eigenaar, goedkeurder, compensatiemaatregel, geplande installatiedatum en vervaldatum van de uitzondering.

Een uitzondering hoort niet stilzwijgend permanent te worden. Herbeoordeel bij nieuwe exploitinformatie, wijziging van exposure of applicatie-release. Compensatiemaatregelen zoals netwerkbeperking verminderen risico niet altijd voldoende.

Koppel het record aan patchinventaris en change. Na toepassing verifieer je packageversie, actieve kernel/service en scanresultaat en sluit je de uitzondering.

---
id: linux-incident-evidence-collection
title: Linux-incidentbewijs verzamelen zonder vluchtige gegevens te overschrijven
category: linux
subcategory: Incidentrespons
description: Geeft een volgorde voor tijd, processen, sockets, mounts en logs bij technische incidentrespons.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, incident response]
tags: [evidence, incident, forensics]
status: general
source: NIST SP 800-86 | https://csrc.nist.gov/pubs/sp/800/86/final | general | 2026-12-01
---
## Verzameling plannen

Volg het incidentplan en chain-of-custody. Noteer hostidentiteit, UTC-tijd, operator, tools en elke uitgevoerde opdracht. Prioriteer vluchtige informatie zoals processen, sockets, routes en actieve mounts wanneer dat binnen de procedure valt.

Bewaar originele logs en maak goedgekeurde kopieën met integriteitschecks. Vermijd reboot, cleanup, package update of logrotate-trigger totdat de bewijsbehoefte is vastgesteld.

Beperk secrets en persoonsgegevens in verzamelde data. Exporteer alleen naar versleutelde, toegangsbeperkte opslag en registreer overdracht. Bij onduidelijkheid escaleer naar forensische responsteams.

---
id: linux-incident-isolation-network
title: Linux-host netwerkisolatie vooraf impact en herstel plannen
category: linux
subcategory: Incidentrespons
description: Maakt onderscheid tussen host-level isolatie en netwerksegmentatie met behoud van beheer- en bewijsroutes.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, incident response, networking]
tags: [isolation, incident, network]
status: general
source: NIST SP 800-61 Rev. 2 | https://csrc.nist.gov/pubs/sp/800/61/r2/final | general | 2026-12-01
---
## Isolatiebesluit

Bij vermoedelijke compromise kan isolatie verdere verspreiding beperken, maar ook bewijs, monitoring of kritieke dienstverlening onderbreken. Bepaal eigenaar, impact, benodigde management route en forensische vereisten.

Gebruik waar mogelijk netwerksegmentatie met centraal loggen en een expliciet herstelpad. Hostfirewallwijzigingen op afstand kunnen beheer verliezen; houd consoletoegang beschikbaar.

Documenteer tijdstip, maatregel, scope, goedkeurder en criteria voor heraansluiting. Controleer na isolatie dat de host niet via tweede interfaces, VPN of managementnetwerk blijft communiceren.

---
id: linux-incident-malware-process-triage
title: Verdacht Linux-proces triageren zonder het direct te beëindigen
category: linux
subcategory: Incidentrespons
description: Legt procesidentiteit, executable, parent, sockets en starttijd vast voor security-escalatie.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, incident response, procfs]
tags: [malware, process, triage]
status: general
source: NIST SP 800-86 | https://csrc.nist.gov/pubs/sp/800/86/final | general | 2026-12-01
---
## Eerst vastleggen

Een verdacht proces beëindigen kan activiteit stoppen maar ook vluchtig bewijs vernietigen. Volg IR-protocol en leg PID, PPID, account, starttijd, commandline, executable path, open files en netwerkverbindingen vast.

Behandel commandline en environment als mogelijk secret. Hash de executable volgens bewijsprocedure en noteer filesystem, inode en timestamps. Vergelijk met package ownership en bekende deploymentbaseline.

Besluit over containment of termination met incident lead. Deel artefacten niet met publieke scanners als ze bedrijfsdata kunnen bevatten. Behoud logs en chain-of-custody.

---
id: linux-security-ssh-failed-login-review
title: Mislukte SSH-authenticaties als patroon beoordelen
category: linux
subcategory: Incidentrespons
description: Groepeert SSH-aanmeldfouten op bron, account en tijd zonder iedere mislukte login als compromise te behandelen.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [OpenSSH, journalctl, security]
tags: [ssh, failed-login, incident]
status: general
source: OpenSSH logging documentation | https://www.openssh.com/manual.html | general | 2026-12-01
---
## Patroon analyseren

Bekijk mislukte authenticaties rond een tijdvenster en groepeer per bronadres, gebruikersnaam en methode. Vergelijk met beheeractiviteiten, scanners en bekende internetblootstelling.

```bash safe admin
journalctl -u ssh --since '-1 hour' --no-pager
```

Unitnaam verschilt per distributie (`ssh` of `sshd`). Logformaat en integratie kunnen anders zijn. Controleer ook centrale SIEM-gegevens en firewalltelemetrie.

Een brute-force patroon kan aanvullende blokkering of exposure-reductie vragen. Wijzig account of firewallbeleid via incidentprocedure. Rotatie van credentials is aangewezen bij aanwijzingen van succesvolle ongeautoriseerde login, niet alleen op basis van algemene ruis.

---
id: linux-security-ssh-successful-login-review
title: Succesvolle Linux-aanmeldingen correleren met beheerwijzigingen
category: linux
subcategory: Incidentrespons
description: Verbindt SSH-loginmomenten met sudo-events, servicewijzigingen en changeaanvragen.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [OpenSSH, sudo, Linux]
tags: [logins, audit, changes]
status: general
source: NIST SP 800-92 log management | https://csrc.nist.gov/pubs/sp/800/92/final | general | 2026-12-01
---
## Events koppelen

Correlleer succesvolle SSH-aanmeldingen met sudo/audit events, configuration management runs, service changes en goedgekeurde changes. Noteer account, source, UTC-tijd en sessiecontext.

Gedeelde accounts en NAT kunnen attributie beperken; leg die onzekerheid vast. Controleer centrale logs omdat lokale logs kunnen zijn aangepast of geroteerd.

Als een login niet wordt herkend, volg het incidentproces en bewaar bewijs. Trek geen conclusies uit alleen een onbekend IP; vergelijk met bastions, VPN en beheerdersschema.

---
id: linux-security-credential-file-permissions
title: Secretbestand-permissies en group access auditen
category: linux
subcategory: Geheimenbeheer
description: Vindt secrets die door te ruime modebits of directory traversal aan onbevoegden zichtbaar zijn.
kind: procedure
platform: Linux
difficulty: beginner
tech: [Linux, permissions, secrets]
tags: [credentials, filesystem, audit]
status: general
source: Linux man-pages project chmod | https://man7.org/linux/man-pages/man1/chmod.1.html | general | 2026-12-01
---
## Pad en eigenaarschap

Controleer secretbestand, parentdirectories, eigenaar, groep, mode en ACL. Ook een mode 600-bestand kan bereikbaar zijn als de serviceaccount eigenaar is maar ongewenste processen onder diezelfde account draaien.

```bash safe admin
namei -l /etc/app/secret.conf
stat -c '%U:%G %a %n' /etc/app/secret.conf
getfacl -p /etc/app/secret.conf
```

Deel geen inhoud. Vergelijk de toegang met wie de service werkelijk moet starten en met secret-rotatiebeleid. Corrigeer gericht en test dat de service nog kan lezen.

Als secret mogelijk is blootgesteld, roteer die; rechten aanpassen trekt kopieën in logs/backups niet terug.

---
id: linux-security-suid-inventory
title: SUID- en SGID-binaries inventariseren tegen baseline
category: linux
subcategory: Beveiligingsbeheer
description: Signaleert privilege-overgangen in executable bestanden voor periodieke hardeningreview.
kind: command
platform: Linux
difficulty: gevorderd
tech: [Linux, find, permissions]
tags: [suid, sgid, audit]
status: general
source: Linux man-pages project chmod special bits | https://man7.org/linux/man-pages/man1/chmod.1.html | general | 2026-12-01
---
## Inventaris en vergelijking

SUID- of SGID-binaries kunnen met verhoogde effective identity draaien. Distributies gebruiken dit voor legitieme tools, dus verwijder niet automatisch elk resultaat.

```bash safe admin
sudo find / -xdev -type f \( -perm -4000 -o -perm -2000 \) -print
```

Beperk de zoekscope en vergelijk met package ownership en goedgekeurde baseline. Filesystemgrens en container mounts beïnvloeden resultaten.

Onbekende of gewijzigde binaries escaleren voor security review. Trek bits pas weg na impacttest; een systeemtool kan anders stoppen met werken. Herhaal inventaris na updates en imagewijzigingen.

---
id: linux-security-world-writable-files
title: World-writable bestanden en directories gericht auditen
category: linux
subcategory: Beveiligingsbeheer
description: Identificeert permissies die ongewenste wijziging mogelijk maken zonder sticky-directorygedrag te negeren.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, find, permissions]
tags: [world-writable, audit, hardening]
status: general
source: Linux man-pages project chmod | https://man7.org/linux/man-pages/man1/chmod.1.html | general | 2026-12-01
---
## Context bij resultaat

World-writable kan op tijdelijke directories bewust voorkomen; sticky bit beperkt daar wie bestanden van anderen kan verwijderen. Zoek met filesystemscope en beoordeel elk resultaat in context.

```bash safe admin
sudo find /var -xdev -perm -0002 -printf '%M %u:%g %p\n'
```

Check ACL, parentdirectory, package ownership en applicatie-eigenaar. Wijzig geen brede paden recursief zonder inventaris; dat kan services breken.

Prioriteer secrets, executables en configuration directories. Corrigeer via baseline of packagebeheer en test de applicatieaccount.

---
id: linux-security-cron-permissions-audit
title: Cron- en systemd-timerbestanden op eigenaarschap auditen
category: linux
subcategory: Beveiligingsbeheer
description: Controleert of geplande taken niet door onbevoegde accounts kunnen worden aangepast.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, cron, systemd]
tags: [scheduled-tasks, permissions, security]
status: general
source: crontab manual | https://man7.org/linux/man-pages/man5/crontab.5.html | general | 2026-12-01
---
## Taakbron controleren

Geplande taken draaien vaak automatisch en soms met verhoogde privileges. Inventariseer crontabs, `/etc/cron.*`, systemd timers, unitbestanden en scripts die door die taken worden aangeroepen.

Controleer owner, mode, symlinks en alle parent directories. Een root-owned crontab die een world-writable script start blijft kwetsbaar.

Vergelijk taken met configuration management en changehistorie. Verwijder geen onbekende taak voordat eigenaar en impact zijn vastgesteld; leg afwijkingen voor aan security en service owner.

---
id: linux-security-scheduled-task-unknown
title: Onbekende geplande Linux-taak triageren
category: linux
subcategory: Incidentrespons
description: Verzamelt bronbestand, eigenaar, commandline, log en persistence-mechanisme vóór containment.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, cron, systemd, incident response]
tags: [persistence, scheduled-task, incident]
status: general
source: NIST SP 800-86 | https://csrc.nist.gov/pubs/sp/800/86/final | general | 2026-12-01
---
## Herkomst vastleggen

Een onbekende cronjob of timer kan legitieme automation zijn of persistence. Bewaar bestandspad, owner, mode, symlink target, commandline, timestamps, unit properties en logevents volgens IR-procedure.

Vergelijk met package inventory, configuration management en change records. Voer het commando niet uit om te zien wat het doet. Hash scripts en bewaar kopieën in beschermde incidentopslag.

Containment of disable uitvoeren met incident lead; stoppen kan schadelijke activiteit onderbreken maar ook bewijs of bedrijfsproces raken. Documenteer actie en effect.

---
id: linux-security-file-capability-drift
title: Linux-file-capabilities met baseline vergelijken
category: linux
subcategory: Beveiligingsbeheer
description: Spoort onverwachte capability-toekenningen op die root-privilege deels aan een executable geven.
kind: command
platform: Linux
difficulty: gevorderd
tech: [Linux, getcap, capabilities]
tags: [capabilities, audit, binaries]
status: general
source: Linux man-pages project capabilities | https://man7.org/linux/man-pages/man7/capabilities.7.html | general | 2026-12-01
---
## Capability-inventaris

File capabilities kunnen een executable specifieke kernelrechten geven zonder volledige setuid root. Inventariseer relevante paden en vergelijk met package en hardeningbaseline.

```bash safe admin
sudo getcap -r /usr /usr/local 2>/dev/null
```

Een capability kan legitiem door een package zijn geïnstalleerd. Controleer herkomst, file hash en wijzigingsdatum voordat je die verwijdert.

Verander capabilities alleen via changebeheer en test functionaliteit. Een brede recursive scan kan lang duren; beperk scope en houd rekening met gemounte filesystems.

---
id: linux-security-sshd-root-login-audit
title: SSH-rootloginbeleid effectief controleren
category: linux
subcategory: SSH-beveiliging
description: Controleert effectieve PermitRootLogin-waarde en uitzonderingen per Match-context.
kind: procedure
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, Linux, security]
tags: [root-login, ssh, hardening]
status: general
source: OpenSSH sshd_config manual PermitRootLogin | https://man.openbsd.org/sshd_config | general | 2026-12-01
---
## Effectief beleid

Lees niet alleen één `sshd_config`-regel: Include-bestanden, volgorde en `Match`-blokken kunnen de effectieve waarde beïnvloeden.

```bash safe admin
sudo sshd -T | grep permitrootlogin
```

Controleer remote-access baseline en break-glass procedure. Schakel root login niet uit voordat named admin accounts, sudo en consoleherstel getest zijn; schakel het ook niet in als gemak voor automation.

Wijzig via het beheerde SSH-configuratieproces, valideer syntax en open een tweede sessie voordat de eerste wordt gesloten. Leg uitzonderingen vast.

---
id: linux-security-firewalld-rich-rules-review
title: Firewalld-rich rules op brede bron- en poortscope reviewen
category: linux
subcategory: Firewallbeheer
description: Beoordeelt rich rules op overmatige bronnen, services en loggingacties.
kind: procedure
platform: Linux met firewalld
difficulty: gevorderd
tech: [firewalld, Linux, security]
tags: [rich-rules, firewall, audit]
status: general
source: firewalld rich language documentation | https://firewalld.org/documentation/man-pages/firewalld.richlanguage.html | general | 2026-12-01
---
## Regelreview

Rich rules kunnen bron, service/port, protocol, logging en action combineren. Review of scope aansluit op asset exposure, subnetplan en change-aanvraag.

```bash safe admin
sudo firewall-cmd --list-rich-rules
sudo firewall-cmd --permanent --list-rich-rules
```

Let op regels die `accept` voor brede ranges geven, dubbele uitzonderingen of onbedoelde runtime/permanentverschillen. Logregels kunnen volume en persoonsgegevens bevatten.

Test een wijziging met een beperkte bron en bewaak counters/logs. Verwijder oude uitzonderingen pas na eigenaarbevestiging.

---
id: linux-security-failed-login-lockout-policy
title: PAM-accountlockoutbeleid en false-positive risico beoordelen
category: linux
subcategory: Identiteitsbeveiliging
description: Brengt lockoutinstellingen, directorybeleid en herstelaccount in kaart vóór wijziging.
kind: reference
platform: Linux
difficulty: gevorderd
tech: [Linux, PAM, authentication]
tags: [pam, lockout, authentication]
status: general
source: Linux-PAM documentation | https://linux-pam.org/Linux-PAM-html/ | general | 2026-12-01
---
## Policy inventariseren

Account lockout kan brute-force tegengaan maar ook denial-of-service of helpdeskbelasting veroorzaken. Identificeer of lokale PAM, SSH, SSSD of centrale identity provider de lockout afdwingt.

Controleer volgorde en moduleopties in de beheerde PAM-configuratie en documenteer threshold, resetperiode, logging en break-glass toegang. Veel distributies genereren PAM-files via authselect of een andere tool; handmatige edits kunnen verloren gaan.

Test met een niet-kritieke account en herstelroute. Wijzig productiebeleid alleen na security review en controleer false positives en lockout alerting.

---
id: linux-security-sudoers-command-scope
title: sudoers-regel op command scope en argumenten beoordelen
category: linux
subcategory: Privilegebeheer
description: Voorkomt dat een beperkte sudo-uitzondering via shellescape of brede argumenten roottoegang geeft.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [sudo, Linux, security]
tags: [sudoers, least-privilege, command-scope]
status: general
source: sudoers manual command matching | https://man7.org/linux/man-pages/man5/sudoers.5.html | general | 2026-12-01
---
## Regel en executable beoordelen

Een sudoers-regel die één command toestaat kan alsnog breed zijn als de executable shell, editor, package manager of scriptbare tool is. Controleer absolute pad, argumenten, writable dependencies en environment.

```bash safe admin
sudo -l -U gebruiker
visudo -c
```

Gebruik `visudo` voor gecontroleerd bewerken en syntaxvalidatie. Vermijd wildcardargumenten tenzij ze formeel zijn geanalyseerd. Controleer dat de executable en scripts root-owned en niet writable voor de gebruiker zijn.

Test als de doelaccount en documenteer de privilegebehoefte. Herbeoordeel uitzonderingen periodiek.

---
id: linux-security-container-host-mount-review
title: Gevoelige hostmounts in Linux-containers op risico reviewen
category: linux
subcategory: Containerbeveiliging
description: Inventariseert toegang tot hostproc, sockets en system directories vanuit containers.
kind: procedure
platform: Linux containers
difficulty: gevorderd
tech: [Linux, Docker, container security]
tags: [host-mounts, containers, isolation]
status: general
source: Docker Engine security documentation | https://docs.docker.com/engine/security/ | general | 2026-12-01
---
## Mountscope bepalen

Host paths zoals `/`, `/proc`, `/sys`, `/dev` en de container runtime socket kunnen de isolatie sterk verminderen. Inventariseer mount source, destination, mode, propagation en eigenaar.

```bash safe
docker inspect --format '{{json .Mounts}}' containernaam
```

Vervang brede mounts door minimale paden. Gebruik read-only waar schrijfwerk niet nodig is, en plaats secrets in een apart beheerd secretmechanisme. Een read-only mount kan nog steeds gevoelige data uitlezen.

Test functionaliteit, logging en upgradeproces na beperking. Laat security reviewen wanneer host namespaces of privileged mode nodig blijven.

---
id: linux-security-kernel-livepatch-status
title: Kernel livepatchstatus en dekking verifiëren
category: linux
subcategory: Patchbeheer
description: Controleert of een livepatchservice actief is en welke kwetsbaarheden of kernelversies worden gedekt.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, kernel, livepatch]
tags: [livepatch, kernel, security-updates]
status: general
source: Ubuntu Livepatch documentation | https://ubuntu.com/security/livepatch/docs | general | 2026-12-01
---
## Dekking vaststellen

Een actieve livepatch agent betekent niet dat iedere kernelbeveiligingsfix live is toegepast. Controleer vendorstatus, running kernel, toegepaste patches, subscription en ondersteunde release.

```bash safe
uname -r
```

Gebruik platformtooling om livepatchstatus te bekijken; namen en commands verschillen tussen leveranciers. Vergelijk met security advisory en compliance scanner.

Livepatch vervangt niet alle updates of rebootvereisten. Plan reguliere kernel-upgrades en herstarts volgens beleid en verifieer na reboot de nieuwe actieve kernel.

---
id: linux-security-cve-package-affected-version
title: CVE-blootstelling aan geïnstalleerde Linux-packageversie koppelen
category: linux
subcategory: Kwetsbaarhedenbeheer
description: Voorkomt onjuiste vergelijking met upstreamversies wanneer distributies backports toepassen.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, CVE, package management]
tags: [cve, backport, vulnerability]
status: general
source: Ubuntu security notices | https://ubuntu.com/security/notices | general | 2026-12-01
---
## Distributieadvies volgen

Distributies kunnen beveiligingsfixes backporten zonder het upstream-versienummer volledig te verhogen. Een ruwe versievergelijking met een CVE-site kan daardoor een false positive opleveren.

Leg distributie, release, package version en repository vast. Vergelijk met officiële security advisory van de distributie en scannerbeleid. Controleer ook containers en applicatiebundles die eigen libraries bevatten.

Documenteer fixed version en updatebron. Als een scanner en vendoradvies verschillen, escaleer met package metadata en advisory referentie in plaats van het probleem te negeren.

---
id: linux-security-ssh-weak-key-review
title: SSH-sleuteltype en sleutelgrootte tegen baseline controleren
category: linux
subcategory: SSH-beveiliging
description: Inventariseert publieke sleutels en vergelijkt type en lengte met actuele organisatie-eisen.
kind: procedure
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, cryptography, Linux]
tags: [ssh-keys, crypto, audit]
status: general
source: OpenSSH ssh-keygen manual | https://man.openbsd.org/ssh-keygen | general | 2026-12-01
---
## Sleutelmetadata beoordelen

Inventariseer publieke sleuteltype, lengte, eigenaar, gebruik en laatste rotatie. Private key-inhoud hoort het systeem niet te verlaten tijdens deze audit.

Gebruik `ssh-keygen -lf` op publieke keys en vergelijk met organisatiebaseline en OpenSSH-versie. Houd rekening met hardware security keys, CA-issued certificates en legacy endpoints.

Vervang sleutels planmatig met overlap en test toegang vóór intrekking van de oude key. Bewaar private keys in goedgekeurde key storage; plaats ze niet in incidenttickets.

---
id: linux-security-systemd-protectsystem
title: ProtectSystem en filesystem sandboxing in systemd beoordelen
category: linux
subcategory: Servicebeveiliging
description: Beperkt write access van een service en brengt benodigde writable directories expliciet in kaart.
kind: concept
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd, Linux, security]
tags: [sandbox, protectsystem, filesystem]
status: general
source: systemd.exec filesystem sandboxing | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | general | 2026-12-01
---
## Writable paths minimaliseren

Systemd filesystem sandboxing kan grote delen van het bestandssysteem read-only maken voor een service. `ProtectSystem=`-varianten en uitzonderingen zoals `ReadWritePaths=` moeten passen bij werkelijk appgedrag.

Inventariseer config, data, runtime en logdirectories en test writes onder de serviceaccount. Een sandbox kan symlinks of mountnamespacegedrag beïnvloeden.

Pas beperkingen in staging toe en bekijk journalfouten. Geef geen brede writable path om één mislukte write te maskeren. Documenteer uitzonderingen en herbeoordeel na app-updates.

---
id: linux-security-protecthome-systemd
title: ProtectHome-instelling van systemd-service op datatoegang beoordelen
category: linux
subcategory: Servicebeveiliging
description: Controleert of een unit toegang heeft tot home-directorydata die de workload niet nodig heeft.
kind: reference
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, Linux, security]
tags: [protecthome, service, data-access]
status: general
source: systemd.exec ProtectHome | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | general | 2026-12-01
---
## Home-toegang beperken

`ProtectHome=` kan home-directories afschermen of read-only maken voor een system service. Controleer of applicatieconfiguratie, certificaten of runtimebestanden onbedoeld in een home-pad staan.

Gebruik een dedicated serviceaccount en een expliciete data-directory. Test secrets, logs en socketpaden nadat de beperking is toegepast.

Een service die veel home-data kan lezen heeft een groter impactgebied. Kies passende isolatie, maar pas uitzonderingen alleen toe met eigenaar en reden. Verifieer effective unitconfiguratie.

---
id: linux-security-systemd-private-tmp
title: PrivateTmp-isolatie voor systemd-services evalueren
category: linux
subcategory: Servicebeveiliging
description: Verklaart tijdelijke-directoryisolatie en compatibiliteitsimpact voor services.
kind: concept
platform: Linux met systemd
difficulty: gemiddeld
tech: [systemd, Linux, tmp]
tags: [privatetmp, isolation, service]
status: general
source: systemd.exec PrivateTmp | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | general | 2026-12-01
---
## Tijdelijke files afschermen

`PrivateTmp=yes` geeft een service een eigen zicht op `/tmp` en `/var/tmp`, zodat processen van andere services daar niet dezelfde bestanden zien. Dit kan cross-service toegang beperken.

Controleer of de applicatie bewust bestanden in `/tmp` deelt met andere processen, scripts of operators. Services die samenwerken kunnen een aparte runtime directory of socket nodig hebben.

Test upgrade, cleanup en crash recovery. PrivateTmp is geen geheimenopslag en garandeert geen encryptie of persistentie. Combineer het met permissions en retentiebeleid.

---
id: linux-security-systemd-no-new-privileges
title: NoNewPrivileges voor systemd-services beoordelen
category: linux
subcategory: Servicebeveiliging
description: Beperkt privilege escalation via execve zonder benodigde servicefunctionaliteit over het hoofd te zien.
kind: concept
platform: Linux met systemd
difficulty: gevorderd
tech: [systemd, Linux, security]
tags: [nonewprivileges, privilege-escalation, hardening]
status: general
source: systemd.exec NoNewPrivileges | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | general | 2026-12-01
---
## Privilege-overgang testen

`NoNewPrivileges=yes` voorkomt dat een proces via execve extra privileges krijgt, onder meer via setuid binaries. Dit kan hardening versterken maar ook een service blokkeren die bewust een privilege helper gebruikt.

Inventariseer subprocessen, helper binaries en capabilities. Test in staging met functionele en upgradepaden. Bekijk logs op permission failures en vergelijk met baseline.

Gebruik geen uitzondering zonder risicoanalyse. Combineer met dedicated user, capabilities, filesystem sandboxing en cgroup controls volgens servicebehoefte.

---
id: linux-security-ssh-allowusers-review
title: SSH AllowUsers en AllowGroups matchcontext auditen
category: linux
subcategory: SSH-beveiliging
description: Controleert welke accounts via globale en Match-regels mogen aanmelden.
kind: procedure
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, Linux, access control]
tags: [allowusers, allowgroups, ssh]
status: general
source: OpenSSH sshd_config manual access control | https://man.openbsd.org/sshd_config | general | 2026-12-01
---
## Toegangslijst verifiëren

`AllowUsers` en `AllowGroups` kunnen toegang beperken, maar meerdere directives en `Match`-blokken beïnvloeden het uiteindelijke resultaat. Inventariseer effectieve configuratie en bedoelde beheeraccounts.

```bash safe admin
sudo sshd -T | grep -E '^(allowusers|allowgroups|denyusers|denygroups)'
```

Test named admin en break-glass accounts in nieuwe sessies voordat je een regel uitrolt. Directorygroepen kunnen caching of naamresolutie hebben.

Wijzig via configuration management en zorg voor consoleherstel. Een te strikte lijst kan alle remote beheer blokkeren.

---
id: linux-security-sshd-maxauthtries-policy
title: SSH MaxAuthTries-instelling op impact beoordelen
category: linux
subcategory: SSH-beveiliging
description: Weegt brute-force beperking af tegen multi-key clients en geautomatiseerde beheeraccounts.
kind: concept
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, Linux]
tags: [maxauthtries, ssh, policy]
status: general
source: OpenSSH sshd_config manual MaxAuthTries | https://man.openbsd.org/sshd_config | general | 2026-12-01
---
## Authenticatiepogingen afstemmen

`MaxAuthTries` beperkt het aantal mislukte methoden per verbinding. Een lage waarde kan brute-forcepogingen begrenzen, maar een client met meerdere sleutels kan die limiet sneller bereiken.

Bekijk logs voor `Too many authentication failures` en welke keys de agent aanbiedt. Laat clients gerichte `IdentityFile`-configuratie gebruiken in plaats van de servergrens breed te verhogen.

Verander de serverwaarde alleen volgens baseline en test automation. Controleer effectieve configuratie met `sshd -T` en houd een bestaande beheerverbinding open.

---
id: linux-security-file-hash-manifest-audit
title: Kritieke configuratiebestanden met hashmanifest monitoren
category: linux
subcategory: Integriteitsbeheer
description: Detecteert onverwachte wijzigingen aan geselecteerde configuratie zonder de hash als enige beveiligingslaag te gebruiken.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, sha256sum, integrity]
tags: [integrity, configuration, audit]
status: general
source: GNU Coreutils manual sha2 utilities | https://www.gnu.org/software/coreutils/manual/html_node/sha2-utilities.html | general | 2026-12-01
---
## Baseline en wijziging

Kies kritieke bestanden met eigenaar en changeproces, zoals SSH-configuratie of sudoers. Genereer een hashmanifest op een vertrouwde beheerhost en bewaar het gescheiden van de gecontroleerde server.

```bash safe
sha256sum /etc/ssh/sshd_config /etc/sudoers
```

Hashwijziging signaleert verschil maar zegt niet wie of waarom. Vergelijk met package/configuration management, metadata, audit logs en goedgekeurde change.

Bescherm het manifest tegen wijziging en roteer de baseline gecontroleerd. Vermijd secrets in manifestpaden of rapporten.

---
id: linux-security-log-retention-incident
title: Logretentie afstemmen op incidentrespons en opslagcapaciteit
category: linux
subcategory: Logging
description: Verbindt bewaartermijn, privacy, centrale forwarding en lokale schijfruimte.
kind: reference
platform: Linux
difficulty: gemiddeld
tech: [Linux, journald, syslog]
tags: [retention, compliance, storage]
status: general
source: NIST SP 800-92 log management | https://csrc.nist.gov/pubs/sp/800/92/final | general | 2026-12-01
---
## Retentieontwerp

Lokale logretentie moet genoeg tijd geven voor incidentdetectie en analyse zonder een volume te vullen. Centrale ingest kan retentie verlengen, maar buffering en outageperioden vragen ook capaciteit.

Bepaal per logtype doel, classificatie, bewaartermijn, toegang en verwijderprocedure. Stel monitoring op diskgebruik en forwarding gaps in.

Automatische cleanup kan bewijs verwijderen. Bevries relevante logs bij een incident volgens legal/security hold. Herbeoordeel retentie bij groei, auditvereiste of nieuwe data class.

---
id: linux-security-rootkit-scan-limitations
title: Rootkit-scannerresultaten als indicator en niet als bewijs behandelen
category: linux
subcategory: Incidentrespons
description: Schetst beperkingen van host-based scans op een mogelijk gecompromitteerd systeem.
kind: concept
platform: Linux
difficulty: gevorderd
tech: [Linux, incident response, security]
tags: [rootkit, detection, forensics]
status: general
source: NIST SP 800-86 | https://csrc.nist.gov/pubs/sp/800/86/final | general | 2026-12-01
---
## Scanresultaat interpreteren

Host-based scanners kunnen bekende patronen en afwijkingen vinden, maar false positives en false negatives zijn mogelijk. Een gecompromitteerde kernel of root account kan scanneruitvoer beïnvloeden.

Gebruik resultaten als triage-signaal naast EDR, package verification, offline media, network telemetry en trusted baselines. Noteer toolversie, signatures, timestamp en scan scope.

Voer geen cleanup van verdachte bestanden uit vóór bewijsbehoud en incidentbesluit. Een schone scan sluit compromise niet uit. Escaleer naar security response wanneer indicators samenhangen.

---
id: linux-security-package-repository-allowlist
title: Toegestane Linux-packagebronnen auditen
category: linux
subcategory: Supply-chainbeveiliging
description: Inventariseert repository's, signing keys en prioriteiten om ongecontroleerde pakketbronnen te herkennen.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, APT, DNF, repositories]
tags: [repository, supply-chain, audit]
status: general
source: Debian sources.list manual | https://manpages.debian.org/sources.list | general | 2026-12-01
---
## Bronlijst beoordelen

Pakketbronnen bepalen welke metadata en software een host kan installeren. Inventariseer repository URL, suite/release, signing key, prioriteit, eigenaar en doelgroep.

Zoek naar persoonlijke mirrors, ongebruikte derde-partijbronnen, wildcard keys en bronnen buiten de goedgekeurde allowlist. Vergelijk met package inventory en configuration management.

Verwijder geen repository die productieafhankelijkheden levert zonder migratieplan. Beperk trust per bron waar ondersteund en monitor keyrotatie. Bewaar auditresultaat met datum.

---
id: linux-security-os-release-eol-inventory
title: Linux-release en end-of-supportstatus in inventaris vastleggen
category: linux
subcategory: Lifecyclebeheer
description: Koppelt distributie, release en supportvenster aan patch- en migratieplanning.
kind: procedure
platform: Linux
difficulty: beginner
tech: [Linux, lifecycle, inventory]
tags: [eol, lifecycle, support]
status: general
source: Ubuntu release cycle | https://ubuntu.com/about/release-cycle | general | 2026-12-01
---
## Supportvenster bijhouden

Inventariseer distributienaam, release, architecture, kernel, package source en workload owner. Vergelijk iedere release met de officiële support lifecycle en contracten.

End-of-support kan betekenen dat security fixes of vendor support beperkt zijn. Leg migratiedeadline, afhankelijkheden, testgroep en exception owner vast.

Controleer containers en appliances afzonderlijk; hostrelease zegt niet welke userlandversie een image gebruikt. Werk inventaris na patching en deployment bij.

---
id: linux-security-cve-remediation-record
title: Linux-CVE-remediatie met bewijs en scannerstatus afsluiten
category: linux
subcategory: Kwetsbaarhedenbeheer
description: Koppelt advisory, pakketupdate, actieve code en rescan aan een controleerbaar ticket.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, vulnerability management]
tags: [cve, remediation, evidence]
status: general
source: NIST NVD | https://nvd.nist.gov/ | general | 2026-12-01
---
## Afsluitvelden

Registreer CVE/advisory, asset, release, package affected/fixed versions, exposure, change-id, installtijd, service restart/reboot, actieve versie, scanner rescan en eventuele compensatiemaatregel.

Een package update is niet voldoende bewijs als een draaiend proces oude libraries gebruikt of kernelversie niet is herstart. Koppel daarom runtime- en scannergegevens.

Als distributie backport toepast, verwijs naar officiële advisory in plaats van alleen upstream versienummer. Sluit exception en plan bij open punten een eigenaar plus deadline.

---
id: linux-incident-preserve-network-connections
title: Actieve netwerkverbindingen bewaren vóór hostcontainment
category: linux
subcategory: Incidentrespons
description: Legt socketstatus, route en proceskoppeling vast voordat interfaces worden geïsoleerd.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, ss, incident response]
tags: [network-connections, evidence, containment]
status: general
source: NIST SP 800-86 | https://csrc.nist.gov/pubs/sp/800/86/final | general | 2026-12-01
---
## Vóór isolatie

Volg incident response en bepaal of vluchtige netwerkgegevens nodig zijn. Leg `ss`-output, routes, interfaces, DNS en relevante process IDs vast met UTC-tijd en operator.

```bash safe admin
sudo ss -plantue
ip address show
ip route show table all
```

Output kan interne endpoints en users bevatten. Bewaar in beschermde incidentopslag. Een live capture kan privacy- en capaciteitseffect hebben; volg goedkeuring.

Na bewijsverzameling voert incident lead isolatie uit met controle op tweede interfaces, VPN, management en out-of-band. Documenteer elke netwerkverandering.

---
id: linux-incident-memory-pressure-evidence
title: Geheugendrukgegevens verzamelen vóór serviceherstart
category: linux
subcategory: Incidentrespons
description: Bewaart process-, memory-, cgroup- en OOM-signalen die na restart kunnen verdwijnen.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, memory, incident response]
tags: [memory, evidence, incident]
status: general
source: Linux kernel PSI documentation | https://docs.kernel.org/accounting/psi.html | general | 2026-12-01
---
## Snapshot van toestand

Voordat je een service herstart, leg memory usage, PSI, top-processen, cgroup stats, OOM events en uptime vast. Herstart kan de relevante piek en procescontext uitwissen.

```bash safe admin
free -h
cat /proc/pressure/memory
ps -eo pid,ppid,user,rss,comm --sort=-rss | head
```

Beperk output en verwijder geen bewijs volgens IR-procedure. Koppel met applicatiemetrics, host telemetry en container limits.

Na capture beslist service owner of restart nodig is. Documenteer voor/na waarden en monitor herhaling.

---
id: linux-incident-log-integrity-copy
title: Logkopie met hash en bronmetadata vastleggen
category: linux
subcategory: Incidentrespons
description: Biedt een basisregistratie voor logexports met tijd, host, bronpad en hash.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, sha256sum, forensics]
tags: [logs, evidence, integrity]
status: general
source: NIST SP 800-86 | https://csrc.nist.gov/pubs/sp/800/86/final | general | 2026-12-01
---
## Kopie en herkomst

Volg chain-of-custody en bewaarbeleid. Noteer originele bron, host, periode, timezone, kopieertijd, operator, tool en bestemming. Maak een read-only kopie naar goedgekeurde incidentopslag.

```bash safe
sha256sum logexport.tar
```

Een hash helpt latere wijziging aan de kopie detecteren, maar bewijst niet dat bronlog authentiek was. Combineer met centrale logging, audit trails en toegangregistratie.

Redigeer niet de bewijsversie; maak voor analyse een afzonderlijke gesanitiseerde kopie. Beperk toegang en retentie.

---
id: linux-incident-service-account-activity
title: Serviceaccountactiviteit en privilegegebruik tijdens incident correleren
category: linux
subcategory: Incidentrespons
description: Verbindt accountlogin, sudo, systemd en applicatielogs zonder gedeelde accounts als individuele identiteit te presenteren.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Linux, auditd, sudo]
tags: [service-account, audit, incident]
status: general
source: NIST SP 800-92 log management | https://csrc.nist.gov/pubs/sp/800/92/final | general | 2026-12-01
---
## Identiteit en bron

Correlleer account, process owner, systemd unit, SSH session, sudo logs en applicatie-events binnen hetzelfde UTC-venster. Serviceaccounts kunnen door meerdere automationjobs worden gebruikt; claim geen individuele attributie zonder bewijs.

Controleer credentials, token rotation en secret manager audit logs. Verzamel relevante logs met chain-of-custody en filter secrets uit analysekopieën.

Als accountmisbruik wordt vermoed, incident lead beslist over credential disable/rotation en serviceherstel. Houd rekening met afhankelijkheden en scheduled jobs.

---
id: linux-incident-root-login-console
title: Break-glass roottoegang tijdens incident gecontroleerd inzetten
category: linux
subcategory: Incidentrespons
description: Borgt goedkeuring, logging, beperkte duur en credentialrotatie voor noodbeheer.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, privileged access, incident response]
tags: [break-glass, root, audit]
status: general
source: NIST SP 800-53 access control | https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final | general | 2026-12-01
---
## Noodtoegang beheersen

Gebruik break-glass alleen wanneer reguliere named admin-toegang onvoldoende is en de incident lead of procedure dat toestaat. Leg reden, approver, host, tijd en operator vast.

Gebruik een individuele, tijdelijk uitgegeven credential via privileged access management waar mogelijk. Deel geen wachtwoord in chat of ticket. Zorg voor sessieregistratie en minimale scope.

Na afloop trek je tijdelijke toegang in, roteer je credential waar nodig en review je command/audit logs. Documenteer welke wijzigingen zijn uitgevoerd en herstel reguliere accounts.

---
id: linux-security-bootloader-password-policy
title: GRUB-bescherming en hersteltoegang samen beoordelen
category: linux
subcategory: Bootbeveiliging
description: Beoordeelt of bootloaderbeveiliging past bij fysieke toegang, encryptie en noodherstel.
kind: concept
platform: Linux
difficulty: gevorderd
tech: [Linux, GRUB, security]
tags: [grub, boot, physical-security]
status: general
source: GNU GRUB manual security | https://www.gnu.org/software/grub/manual/grub/grub.html | general | 2026-12-01
---
## Fysieke en recoverygrens

Bootloaderbeveiliging kan ongeautoriseerde kernelopties of single-user toegang beperken. De juiste maatregel hangt samen met schijfencryptie, secure boot, fysieke datacenterbeveiliging en recoveryprocedure.

Een bootloader-wachtwoord kan ook herstel vertragen als credentials niet beschikbaar zijn. Beheer secrets buiten de host, test recovery en documenteer verantwoordelijkheden.

Wijzig GRUB alleen met consoletoegang en backup van config. Verifieer na herstart dat normale boot en recovery-pad werken zonder de beveiligingscontrole te verzwakken.

---
id: linux-hardening-usb-storage-module
title: USB-opslag uitschakelen alleen na device- en herstelanalyse
category: linux
subcategory: Endpointbeveiliging
description: Weegt removable-media risico af tegen benodigde beheer-, backup- en recoverydevices.
kind: concept
platform: Linux
difficulty: gevorderd
tech: [Linux, USB, hardening]
tags: [usb-storage, policy, endpoint]
status: general
source: Linux kernel USB documentation | https://docs.kernel.org/driver-api/usb/index.html | general | 2026-12-01
---
## Beleid en uitzonderingen

USB-opslag kan data exfiltratie en malware introduceren, maar kan ook nodig zijn voor recovery, provisioning of gecontroleerde hardware. Inventariseer use cases en fysieke toegang.

Gebruik endpoint management, device allowlisting en audit waar beschikbaar. Een module blacklist kan na updates of boot anders werken en kan herstelprocessen blokkeren.

Test uitschakeling op representatieve systemen en houd een exceptionproces. Controleer dat backup- en recoveryteams nog een goedgekeurde route hebben.

---
id: linux-hardening-serial-console-access
title: Seriële consoletoegang en loginbeleid op Linux-server auditen
category: linux
subcategory: Endpointbeveiliging
description: Inventariseert console getty, fysieke poorttoegang en credentials als alternatieve beheerroute.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, systemd, console]
tags: [serial-console, access-control, server]
status: general
source: systemd getty documentation | https://www.freedesktop.org/software/systemd/man/latest/systemd-getty-generator.html | general | 2026-12-01
---
## Alternatieve toegang inventariseren

Een server kan via virtuele console, seriële poort of fysieke terminal bereikbaar zijn, los van SSH. Controleer actieve getty-units, credentials, console server ACL's en auditregistratie.

Beperk fysieke en out-of-band toegang volgens rol. Een getty uitschakelen kan herstel tijdens netwerkuitval blokkeren; laat platform owner de noodroute bevestigen.

Documenteer welke consolepaden bestaan en hoe sessies worden gelogd. Test toegang en recovery in een gecontroleerde oefening.

---
id: linux-security-authentication-pam-stack-review
title: PAM-stackwijziging reviewen op volgorde en lockoutrisico
category: linux
subcategory: Identiteitsbeveiliging
description: Benadrukt modulevolgorde, control flags en consoleherstel bij wijziging van authenticatie.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux-PAM, authentication]
tags: [pam, authentication, change]
status: general
source: Linux-PAM application developers guide | https://linux-pam.org/Linux-PAM-html/ | general | 2026-12-01
---
## Stack en herstel testen

PAM-regels worden in volgorde toegepast en control flags bepalen hoe succes of falen doorwerkt. Een wijziging kan SSH, sudo, console en lokale services tegelijk raken.

Review alle service-specifieke includes, distro tooling en directory integration. Maak een gecontroleerde kopie en behoud een open root-capable console vóór wijziging.

Test geldige login, ongeldige login, expired account, sudo en break-glass. Sluit de bestaande sessie niet voordat nieuwe toegang is bewezen. Laat security en identity teams beoordelen.

---
id: linux-security-ssh-password-auth-decision
title: SSH-passwordauthentication beleid en fallback beoordelen
category: linux
subcategory: SSH-beveiliging
description: Weegt wachtwoordlogin af tegen MFA, sleutelbeheer en beheerherstel.
kind: concept
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, authentication, security]
tags: [password-auth, ssh, mfa]
status: general
source: OpenSSH sshd_config manual PasswordAuthentication | https://man.openbsd.org/sshd_config | general | 2026-12-01
---
## Fallbackontwerp

SSH-wachtwoordauthenticatie kan een herstelroute bieden maar verhoogt exposure aan password spraying. Beoordeel internetblootstelling, MFA, rate limiting, account policy en bastionontwerp.

Controleer effectieve `PasswordAuthentication`, PAM, `AuthenticationMethods` en uitzonderingen. Een client die een password prompt toont betekent niet dat serverbeleid dat accepteert.

Wijzig niet globaal zonder tested named admin access en break-glass route. Monitor logs en stem beleid af met identity/security. Gebruik sterke, unieke credentials en MFA waar de architectuur dat ondersteunt.

---
id: linux-security-tls-private-key-permissions
title: TLS-private-keyrechten en servicegroep controleren
category: linux
subcategory: Geheimenbeheer
description: Controleert sleutelbestandstoegang voor de service zonder private key-inhoud te tonen.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, TLS, permissions]
tags: [private-key, tls, secrets]
status: general
source: OpenSSL certificate documentation | https://docs.openssl.org/3.5/man1/openssl-pkey/ | general | 2026-12-01
---
## Bestandstoegang controleren

TLS-private keys moeten alleen leesbaar zijn voor de service-identiteit of een goedgekeurde secret agent. Inspecteer metadata, ACL en parent directory; print de key niet naar terminal of ticket.

```bash safe admin
namei -l /etc/ssl/private/service.key
stat -c '%U:%G %a %n' /etc/ssl/private/service.key
```

Vergelijk met de serviceaccount en renewal tool. Een te strakke mode kan reload laten falen; een te ruime mode kan credential compromise veroorzaken.

Pas owner/group/mode gericht via PKI procedure aan en test handshake zonder sleutel te exporteren. Roteer als de key mogelijk is blootgesteld.

---
id: linux-security-certbot-renewal-status
title: Certbot-renewalstatus en timer of cronjob controleren
category: linux
subcategory: TLS-beheer
description: Controleert automatische certificaatvernieuwing en voorkómt expiratie door uitgevallen scheduling.
kind: procedure
platform: Linux met Certbot
difficulty: gemiddeld
tech: [Linux, Certbot, TLS]
tags: [certbot, renew, certificates]
status: general
source: Certbot documentation | https://eff-certbot.readthedocs.io/en/stable/using.html | general | 2026-12-01
---
## Renewalpad verifiëren

Inventariseer Certbot-versie, installatiebron, scheduler-unit en renewalconfiguratie. Er kan een systemd timer of cronjob actief zijn; controleer één bedoelde mechaniek.

```bash safe admin
systemctl list-timers --all | grep -i certbot
sudo certbot certificates
```

Gebruik `certbot renew --dry-run` alleen volgens de leverancierprocedure en let op staging endpoints. Controleer DNS challenge credentials, webserver hook en certificate deploy/reload.

Na een renewal test je de daadwerkelijk gepresenteerde certificaatketen. Houd private key, account credentials en logs beschermd.

---
id: linux-security-tls-chain-intermediate
title: Ontbrekende intermediate CA in TLS-keten diagnosticeren
category: linux
subcategory: TLS-beheer
description: Onderscheidt server chain deployment van ontbrekende root trust op de client.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [OpenSSL, TLS, certificates]
tags: [intermediate-ca, tls-chain, certificate]
status: general
source: OpenSSL verification options | https://docs.openssl.org/3.5/man1/openssl-verification-options/ | general | 2026-12-01
---
## Chain per peer bekijken

Een server hoort doorgaans de benodigde intermediate certificates te presenteren. Een browser of client kan soms een ontbrekende intermediate ophalen of cachen, waardoor clients verschillend reageren.

Gebruik `openssl s_client -showcerts` tegen de bedoelde hostname en compare de getoonde chain met PKI-uitgifte. Controleer ook SNI, load balancer en backendconsistentie.

Installeer niet zomaar extra roots op clients om een incompleet serverpakket te maskeren. Herstel de chain op de terminator en test vanuit een schone client met de juiste trust store.

---
id: linux-security-cert-renewal-key-continuity
title: Certificaatvernieuwing met sleutelrotatie en continuïteit plannen
category: linux
subcategory: TLS-beheer
description: Bepaalt of een nieuwe issuance dezelfde of een nieuwe private key gebruikt en hoe clients worden gecontroleerd.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [TLS, PKI, Linux]
tags: [renewal, key-rotation, certificates]
status: general
source: Let's Encrypt documentation renewals | https://letsencrypt.org/docs/renewal/ | general | 2026-12-01
---
## Rotatiescope bepalen

Certificaatvernieuwing kan bestaande key hergebruiken of een nieuwe key aanmaken, afhankelijk van client en renewalbeleid. Bepaal key lifecycle, SANs, chain en deployment targets vóór de wijziging.

Stel de nieuwe key veilig op, deploy naar alle terminators en voorkom dat oude en nieuwe instances inconsistent serveren. Controleer load balancers, containers en sidecars.

Na rotatie test je hostname, chain, expiry, private-key match en applicatiehealth. Trek oude key en certificaat in volgens PKI beleid en houd rollbackmateriaal veilig.

---
id: linux-security-https-hsts-server-check
title: HSTS-header controleren vanaf Linux-client
category: linux
subcategory: Webbeveiliging
description: Controleert of HTTPS-response de verwachte Strict-Transport-Security header bevat.
kind: command
platform: Linux
difficulty: beginner
tech: [curl, HTTPS, security]
tags: [hsts, headers, web]
status: general
source: OWASP HTTP Strict Transport Security Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Strict_Transport_Security_Cheat_Sheet.html | general | 2026-12-01
---
## Responseheader bekijken

HSTS laat browsers een site via HTTPS benaderen nadat een geldige response is ontvangen. Controleer header op het juiste hostname, redirectpad en TLS-terminator.

```bash safe
curl -sSI https://voorbeeld.invalid/ | grep -i strict-transport-security
```

Gebruik de productiehost alleen binnen goedgekeurde testscope. `includeSubDomains` en preload vergroten impact; controleer dat alle betrokken subdomeinen HTTPS ondersteunen voordat zulke opties worden ingezet.

Een header op één backend bewijst niet dat alle load balancer nodes dezelfde configuratie hebben. Test meerdere endpoints en documenteer de bron van de response.

---
id: linux-security-csp-header-review
title: Content-Security-Policy responseheader vanaf Linux controleren
category: linux
subcategory: Webbeveiliging
description: Inventariseert de CSP die een endpoint daadwerkelijk serveert zonder policy als complete XSS-fix te zien.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [curl, HTTP, security]
tags: [csp, headers, web]
status: general
source: OWASP Content Security Policy Cheat Sheet | https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html | general | 2026-12-01
---
## Effectieve CSP uitlezen

Bekijk responseheaders van de externe endpoint, inclusief redirects en reverse proxy. CSP kan via header of HTML meta worden ingesteld; de beleidsterkte hangt af van directives en gebruikte sources.

```bash safe
curl -sSI https://voorbeeld.invalid/ | grep -i content-security-policy
```

Gebruik browser report-only monitoring om beleid te verfijnen waar passend. Een CSP verandert applicatiegedrag en kan resources breken; test scripts, styles, fonts en API endpoints.

Behandel CSP als defense-in-depth, niet als vervanging voor output encoding en veilige templating. Beheer policy in de juiste webserver of applicatielaag.

---
id: linux-security-nginx-config-test
title: Nginx-configuratie testen vóór reload
category: linux
subcategory: Webserverbeveiliging
description: Valideert config, includes en certificaatpaden voordat nginx een nieuwe configuratie serveert.
kind: procedure
platform: Linux met Nginx
difficulty: beginner
tech: [Nginx, Linux, TLS]
tags: [nginx, config-test, reload]
status: general
source: Nginx command-line switches | https://nginx.org/en/docs/switches.html | general | 2026-12-01
---
## Test en reload

Maak een backup of gebruik version control en test eerst de volledige config met `nginx -t`. Deze controle leest includes en kan ontbrekende certificaten, directives of syntaxisfouten melden.

```bash safe admin
sudo nginx -t
```

Als de test slaagt, reload je via de service manager volgens changeprocedure. Een test zegt niet dat routes, application upstreams of TLS-hostnames functioneel zijn.

Controleer daarna service status, error log, health endpoint en externe handshake. Houd rollback naar vorige config beschikbaar.

---
id: linux-security-nginx-server-tokens
title: Nginx-versie-informatie en responseheaders beoordelen
category: linux
subcategory: Webserverbeveiliging
description: Controleert serverheader en foutpagina's zonder security te reduceren tot versie-verbergen.
kind: concept
platform: Linux met Nginx
difficulty: gemiddeld
tech: [Nginx, HTTP, Linux]
tags: [server-header, hardening, web]
status: general
source: Nginx core module server_tokens | https://nginx.org/en/docs/http/ngx_http_core_module.html#server_tokens | general | 2026-12-01
---
## Headergedrag

Nginx `server_tokens` beïnvloedt versie-informatie in serverheader en error pages. Verbergen vermindert onnodige productinformatie maar vervangt geen patching, configuratiecontrole of vulnerability management.

Bekijk effectieve configuratie en respons van meerdere endpoints. Een reverse proxy of upstream kan headers toevoegen of overschrijven.

Wijzig via beheerde config, test `nginx -t` en controleer na reload. Houd product- en patchinventaris intern beschikbaar voor beheer, ook als de publieke header minimaal is.

---
id: linux-security-apache-config-test
title: Apache HTTP Server-configuratie vóór graceful reload controleren
category: linux
subcategory: Webserverbeheer
description: Valideert syntaxis en actieve vhosts voordat Apache configuratie opnieuw inleest.
kind: procedure
platform: Linux met Apache HTTP Server
difficulty: beginner
tech: [Apache, Linux, HTTP]
tags: [apache, config-test, virtual-hosts]
status: general
source: Apache httpd command line options | https://httpd.apache.org/docs/2.4/programs/httpd.html | general | 2026-12-01
---
## Configuratie valideren

Gebruik de configuratietest van de geïnstalleerde Apache-versie voordat je reload uitvoert. Controleer ook welke configroot en vhostfiles de service werkelijk gebruikt.

```bash safe admin
sudo apachectl configtest
sudo apachectl -S
```

Een `Syntax OK` controleert configuratie maar geen upstream applicatie of certificaatketen vanuit een client. Na graceful reload verifieer je status, error log en request health.

Plan wijziging en rollback en bewaar bestaande certificates/configs volgens beheerbeleid. Test vhost routing per hostname.

---
id: linux-security-apache-modules-inventory
title: Apache geladen modules en onnodige features inventariseren
category: linux
subcategory: Webserverbeveiliging
description: Brengt actieve modules in kaart als onderdeel van attack surface en lifecycle review.
kind: command
platform: Linux met Apache HTTP Server
difficulty: gemiddeld
tech: [Apache, Linux, security]
tags: [modules, attack-surface, web]
status: general
source: Apache httpd command line options | https://httpd.apache.org/docs/2.4/programs/httpd.html | general | 2026-12-01
---
## Modulelijst bekijken

Inventariseer geladen modules en koppel ze aan functionaliteit die een site nodig heeft.

```bash safe
apachectl -M
```

Controleer distributieconfiguratie, virtual hosts en dependencies voordat je een module uitschakelt. Een module kan door een proxy, auth of TLS-config nodig zijn.

Verwijder alleen ongebruikte features via version control en changebeheer. Test alle vhosts, authenticatie en redirects in staging en controleer logs na reload.

---
id: linux-nginx-upstream-health-failure
title: Nginx upstream-fouten koppelen aan backendbereikbaarheid
category: linux
subcategory: Webserverdiagnose
description: Onderscheidt proxyconfiguratie, DNS, TCP-connectie en backendrespons bij 502- of 504-fouten.
kind: troubleshooting
platform: Linux met Nginx
difficulty: gemiddeld
tech: [Nginx, HTTP, Linux]
tags: [upstream, 502, 504]
status: general
source: Nginx proxy module documentation | https://nginx.org/en/docs/http/ngx_http_proxy_module.html | general | 2026-12-01
---
## Foutlaag identificeren

Een 502 of 504 kan wijzen op upstream DNS, connectie, TLS, timeout of applicatiefout. Bekijk access- en errorlogs met requesttijd en upstream-status.

Test vanaf de Nginx-host of de backend bereikbaar is met een gecontroleerde request. Controleer resolver, route, firewall, backend listener en TLS-naam. Deel geen auth headers of persoonsgegevens.

Verhoog timeouts niet direct; dat kan wachtrijen en resourcegebruik verergeren. Bepaal of backend traag is, reconnect nodig heeft of response groter is dan de configuratie toestaat. Escaleer met correlation ID.

---
id: linux-certbot-webroot-path-verify
title: Certbot webroot-challengepad vóór issuance valideren
category: linux
subcategory: TLS-beheer
description: Controleert dat ACME HTTP challengebestanden vanaf het publieke endpoint bereikbaar worden.
kind: procedure
platform: Linux met Certbot en webserver
difficulty: gemiddeld
tech: [Certbot, ACME, Nginx]
tags: [acme, webroot, certificate]
status: general
source: Certbot webroot documentation | https://eff-certbot.readthedocs.io/en/stable/using.html#webroot | general | 2026-12-01
---
## Challengepad testen

Webroot-validatie vereist dat de ACME challengefile onder het juiste documentroot wordt geschreven en via alle load balancer/routes bereikbaar is. Controleer vhost, DNS, redirects en file permissions.

Maak een niet-secret testbestand in het verwachte challengepad en vraag het vanaf een geautoriseerde externe route op. Verwijder de testfile na bevestiging.

Voer daarna issuance of renewal via de goedgekeurde procedure uit. Let op rate limits en gebruik staging voor troubleshooting waar passend. Controleer dat het nieuwe certificaat wordt gedeployed en door de webserver gepresenteerd.

---
id: linux-backup-ssh-host-identity
title: Backup naar SSH-host authenticeren met vaste hostkey
category: linux
subcategory: Back-up en herstel
description: Voorkomt dat geautomatiseerde backupjobs stilzwijgend een gewijzigde remote host vertrouwen.
kind: procedure
platform: Linux en OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, backup, Linux]
tags: [backup, hostkey, ssh]
status: general
source: OpenSSH ssh_config manual StrictHostKeyChecking | https://man.openbsd.org/ssh_config | general | 2026-12-01
---
## Trust vooraf inrichten

Een geautomatiseerde backupjob moet de remote hostkey via een vertrouwd kanaal vastleggen. Schakel hostkeycontrole niet uit om unattended jobs te laten slagen.

Beheer `known_hosts` voor de serviceaccount met restricted rights en gebruik een expliciete hostnaam/poort. Bij rotatie verifieert de storage-eigenaar fingerprint, werkt de trust store bij en documenteert het venster.

Test een backup- en restore-run en controleer logs zonder secrets. Een hostkey mismatch hoort de job te laten falen en alert te genereren totdat de identiteit is bevestigd.

---
id: linux-backup-destination-quota-monitor
title: Back-upbestemming op vrije ruimte en quota monitoren
category: linux
subcategory: Back-up en herstel
description: Detecteert capaciteitslimieten vóór backupjobs incompleet worden of bestaande herstelpunten verdwijnen.
kind: procedure
platform: Linux
difficulty: beginner
tech: [Linux, filesystem, backup]
tags: [backup, capacity, quota]
status: general
source: GNU Coreutils df manual | https://www.gnu.org/software/coreutils/manual/html_node/df-invocation.html | general | 2026-12-01
---
## Destination health

Monitor filesystemruimte, inodes, user quota, retention en ingest rate op backupbestemmingen. Een destination kan vol lijken door snapshots of quota terwijl globale `df` nog ruimte toont.

Controleer retentiebeleid en verwachte groei vóór cleanup. Verwijder geen restore point alleen om de volgende job te laten slagen zonder herstelimpact te beoordelen.

Test restore van een bestaand punt na lifecyclewijziging. Alarm moet ruim vóór de capaciteit nul bereikt worden en de eigenaar moet duidelijke uitbreidings- of retentieactie hebben.

---
id: linux-backup-service-freeze-impact
title: Applicatie-impact van backup quiesce of freeze meten
category: linux
subcategory: Back-up en herstel
description: Maakt freeze-duur, timeout en watchdog expliciet in een snapshot-runbook.
kind: template
platform: Linux
difficulty: gevorderd
tech: [Linux, backup, systemd]
tags: [freeze, quiesce, snapshot]
status: general
source: Linux kernel filesystem freeze documentation | https://docs.kernel.org/filesystems/ | general | 2026-12-01
---
## Runbookvelden

Noteer applicatie, filesystems, quiesce-command, maximale freeze-duur, snapshotactie, thaw-verificatie, timeout-handler, service health check en rollbackcontact.

Test het scenario met storagevertraging en onderbroken automation. Iedere freeze moet gegarandeerd worden opgeheven, ook als de snapshot mislukt. Meet de maximale pauze en gebruikersimpact.

Laat application owner de consistentiegrens bevestigen. Controleer restore na implementatie en monitor de eerstvolgende geplande backup.

---
id: linux-ops-change-command-rollback-log
title: Linux-beheercommando's in change-uitvoering reproduceerbaar loggen
category: linux
subcategory: Operationeel beheer
description: Legt vast welke opdrachten, operator, host en uitkomst bij een productiechange horen.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, change management]
tags: [change, commands, audit]
status: general
source: NIST SP 800-128 configuration management | https://csrc.nist.gov/pubs/sp/800/128/upd1/final | general | 2026-12-01
---
## Uitvoeringsrecord

Leg change-ID, hostgroep, operator, start/eindtijd in UTC, commando of automationversion, uitvoerstatus, afwijking, health check en rollbackactie vast.

Redigeer wachtwoorden, tokens, persoonsgegevens en interne data die niet noodzakelijk zijn. Bewaar originele logs alleen in goedgekeurde auditopslag.

Een reproduceerbaar record helpt review en terugval, maar is geen vervanging voor pre-check, peer review of risicoanalyse. Sluit het change pas na functionele validatie en monitoring.

---
id: linux-ops-maintenance-runbook-precheck
title: Linux-onderhoudsrunbook met prechecks en stopcriteria maken
category: linux
subcategory: Operationeel beheer
description: Standaardiseert impactcontrole, observability, toestemming en besluitpunten voor onderhoud.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, operations]
tags: [runbook, maintenance, precheck]
status: general
source: NIST SP 800-128 configuration management | https://csrc.nist.gov/pubs/sp/800/128/upd1/final | general | 2026-12-01
---
## Runbookstructuur

Leg doel, scope, eigenaar, klantimpact, afhankelijkheden, backup/restore, prechecks, commando's, verwachte output, stopcriteria, rollback, health checks en escalatiecontacten vast.

Definieer stopcriteria vóór de change, zoals onverwachte errors, health check fail, monitoringverlies of overschreden downtime. Laat de operator niet onder tijdsdruk zelf de risicogrens improviseren.

Test runbook in staging en review na iedere productie-uitvoering. Verouderde stappen kunnen gevaarlijker zijn dan ontbrekende documentatie.

---
id: linux-ops-service-owner-escalation
title: Linux-service-escalatie met benodigde diagnosegegevens voorbereiden
category: linux
subcategory: Operationeel beheer
description: Verbetert overdracht met impact, scope, tijdlijn, bewijs en reeds uitgevoerde checks.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, incident management]
tags: [escalation, handoff, incident]
status: general
source: NIST SP 800-61 incident handling | https://csrc.nist.gov/pubs/sp/800/61/r2/final | general | 2026-12-01
---
## Escalatiepakket

Neem service/host, business-impact, starttijd, omvang, foutmelding, relevante logs, versies, recente changes, health metrics en uitgevoerde checks op. Geef onderscheid aan tussen waarneming en hypothese.

Redigeer secrets en persoonsgegevens. Bewaar originele output op goedgekeurde locatie en verwijs met toegangsbeperkte link.

Vermeld welke actie al is geprobeerd, wat veranderde en wat de volgende veilige stap is. Benoem benodigde eigenaar of beslisser en geef een terugbelpunt.

---
id: linux-ops-downtime-notification-technical
title: Technische downtimecommunicatie voor Linux-onderhoud voorbereiden
category: linux
subcategory: Operationeel beheer
description: Verbindt technische change-window, gebruikersimpact, statusupdates en herstelmelding.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, change management]
tags: [downtime, communication, maintenance]
status: general
source: NIST SP 800-128 configuration management | https://csrc.nist.gov/pubs/sp/800/128/upd1/final | general | 2026-12-01
---
## Berichtvelden

Noem service, geplande start/eindtijd en timezone, gebruikersimpact, betrokken omgeving, verwachte onderbreking, contactkanaal en statusupdatefrequentie.

Na uitvoering meld je resultaat, resterende risico's, bekende degradatie en of monitoring/herstelcontroles slagen. Geef geen ongeverifieerde oorzaak of tijdlijn als feit.

Bij uitloop: update op afgesproken interval, benoem besluit en nieuwe verwachting en escaleer volgens de change owner. Sluit gebruikerscommunicatie pas na service owner acceptance.

---
id: linux-ops-host-retirement-checklist
title: Linux-host gecontroleerd uitfaseren en data-eigenaarschap overdragen
category: linux
subcategory: Lifecyclebeheer
description: Voorkomt dat DNS, backups, monitoring, keys of data achterblijven bij serverontmanteling.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, lifecycle, operations]
tags: [decommission, inventory, data]
status: general
source: NIST SP 800-88 media sanitization | https://csrc.nist.gov/pubs/sp/800/88/r1/final | general | 2026-12-01
---
## Uitfasering controleren

Bevestig eigenaar, afhankelijkheden, change approval, backup/restorebehoefte, data-classificatie, DNS, IPAM, certificates, service accounts, firewall, monitoring, inventory en support contract.

Schakel verkeer eerst gecontroleerd uit en verifieer dat consumers verhuisd zijn. Bewaar logs en configuratie volgens retentie. Vernietig of sanitize storage via goedgekeurde media procedure; `rm` is geen secure wipe garantie.

Verwijder credentials en toegang, archiveer build/config records en werk CMDB/monitoring bij. Laat service owner bevestigen dat de host weg kan.

---
id: linux-ops-disk-growth-owner-report
title: Diskgroei rapporteren met mount, eigenaar en trend
category: linux
subcategory: Capaciteitsbeheer
description: Maakt een diskruimte-escalatie actiegericht in plaats van alleen een percentage te melden.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, df, du, capacity]
tags: [disk-growth, capacity, reporting]
status: general
source: GNU Coreutils df manual | https://www.gnu.org/software/coreutils/manual/html_node/df-invocation.html | general | 2026-12-01
---
## Rapportagevelden

Vermeld host, mountpoint, filesystemtype, total/used/available bytes, inodegebruik, meettijd, groeisnelheid, top directorys binnen scope, service-eigenaar en voorspelde datum tot threshold.

Noem of open deleted files, snapshots of quotas zijn onderzocht. Vermijd bestandinhoud en persoonsgegevens in rapport.

Geef een voorstel: retentie review, cleanup door eigenaar, uitbreiding of workloadanalyse. Verwijder data niet zonder lifecycle policy en owner approval. Monitor na actie.

---
id: linux-ops-certificate-expiry-register
title: TLS-certificaatinventaris met eigenaar en renewalpad beheren
category: linux
subcategory: Lifecyclebeheer
description: Houdt SANs, terminator, expiry, issuer en automatische vernieuwing bij.
kind: template
platform: Linux
difficulty: beginner
tech: [TLS, certificates, operations]
tags: [certificate, inventory, renewal]
status: general
source: Let's Encrypt documentation | https://letsencrypt.org/docs/ | general | 2026-12-01
---
## Inventarisvelden

Registreer DNS-name, SANs, service-eigenaar, certificate issuer, serial, notAfter, key location/manager, TLS terminator, renewal automation, reload action, monitoring alarm en rollback contact.

Bewaar private key nooit in het register. Koppel aan een secret store of restricted path reference. Controleer of meerdere load balancer nodes of containers hetzelfde cert ontvangen.

Plan alarms met voldoende lead time en test renewal plus deployment. Na rotatie controleer je de extern gepresenteerde chain.

---
id: linux-ops-user-offboarding-host-keys
title: Linux-account offboarding en SSH-key intrekking controleren
category: linux
subcategory: Identiteitsbeheer
description: Verwijdert toegang gecontroleerd en bewaart eigenaarschap van bestanden en automatisering.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, SSH, account management]
tags: [offboarding, ssh-keys, access]
status: general
source: OpenSSH authorized_keys documentation | https://man.openbsd.org/sshd | general | 2026-12-01
---
## Toegang en eigenaarschap

Bevestig accountowner, einddatum, sudo privileges, SSH keys, API tokens, scheduled jobs, service ownership, group membership en toegang via directory of bastion.

Schakel centrale identiteit en lokale uitzonderingen uit via de aangewezen beheerbron. Controleer ook `authorized_keys`, `AllowUsers`, sudoers drop-ins en automation secrets. Bewaar bestanden en logs volgens retentie; verwijder niet blind de home-directory.

Test dat reguliere beheer- en serviceaccounts blijven werken. Trek persoonlijke credentials in en documenteer uitzonderingen met eigenaar en deadline.

---
id: linux-ops-admin-account-review
title: Linux-beheeraccounts periodiek reviewen
category: linux
subcategory: Identiteitsbeheer
description: Inventariseert privileged users, sudo-regels, laatste gebruik en noodaccounts.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, sudo, identity]
tags: [admin-accounts, access-review, audit]
status: general
source: NIST SP 800-53 account management | https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final | general | 2026-12-01
---
## Review uitvoeren

Exporteer accounts met shell login, sudo privileges, wheel/admin group membership, SSH access en centrale directory grants. Koppel elke toegang aan persoon, rol, owner, approval en expiry.

Controleer shared, dormant, break-glass en vendor accounts afzonderlijk. `last` of loginlogs kunnen aanwijzingen geven maar tonen niet iedere automation use.

Laat service owner en access owner reviewen en trek ongebruikte privileges gecontroleerd in. Test noodtoegang en registreer exceptions met periodieke herbeoordeling.

---
id: linux-ops-breakglass-test
title: Linux break-glass account periodiek testen en auditen
category: linux
subcategory: Identiteitsbeheer
description: Zorgt dat noodtoegang werkt maar niet onbewaakt of ongecontroleerd blijft bestaan.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, privileged access]
tags: [break-glass, testing, audit]
status: general
source: NIST SP 800-53 emergency access | https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final | general | 2026-12-01
---
## Test met gecontroleerde toegang

Plan een periodieke test met approver, hostgroep, credential vault, console route, monitoring en rollback. Gebruik een non-critical host of formele oefening om impact te beperken.

Controleer dat credentials beschikbaar zijn voor bevoegde responders, MFA/checkout werkt, sessie wordt gelogd en toegang na test weer is afgesloten.

Roteer secrets volgens policy, bewaar geen wachtwoord in het testverslag en leg afwijkingen vast. Een noodaccount dat nooit getest is kan tijdens incident onbruikbaar blijken.

---
id: linux-ops-service-certificate-owner-map
title: Servicecertificaat aan host en applicatie-eigenaar koppelen
category: linux
subcategory: Documentatie
description: Maakt duidelijk wie een certificaat verlengt wanneer meerdere services hetzelfde domein gebruiken.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, TLS, service management]
tags: [certificate-owner, documentation, tls]
status: general
source: Let's Encrypt documentation | https://letsencrypt.org/docs/ | general | 2026-12-01
---
## Eigenaarschap vastleggen

Noteer per certificaat DNS-name/SAN, ingress/terminator, backendservice, hostgroep, technisch eigenaar, change queue, renewal identity, deployment automation en alarmroute.

Leg vast of het certificaat centraal, op elke host, in container secret of hardware device wordt beheerd. Verwijs naar secret storage zonder private key te kopiëren.

Test bij wijzigingen alle terminators. Stel eigenaar en escalatie in voordat een expiry-alarm ontstaat. Review de mapping na migratie en uitfasering.

---
id: linux-ops-linux-release-upgrade-readiness
title: Linux-major-release upgrade readiness vastleggen
category: linux
subcategory: Lifecyclebeheer
description: Inventariseert applicatiecompatibiliteit, repositories, drivers en herstelplan vóór major upgrade.
kind: template
platform: Linux
difficulty: gevorderd
tech: [Linux, lifecycle, migration]
tags: [release-upgrade, readiness, migration]
status: general
source: Ubuntu release upgrade documentation | https://ubuntu.com/server/docs/how-to/software/upgrade-your-release | general | 2026-12-01
---
## Readinessvelden

Registreer huidige en doelrelease, supportdatum, hardware/VM compatibility, kernel modules, package repositories, app matrix, backup restore test, config drift, downtime, owner en rollback.

Controleer third-party packages, held packages, disk headroom, bootloader en remote console. Test upgrade en restore op representatieve staging workload.

Na pilot valideer je boot, services, agents, monitoring, certificates, firewall en backups. Plan productie per batch met duidelijke stopcriteria.

---
id: linux-ops-kernel-livepatch-exception
title: Livepatch-only periode als tijdelijke kerneluitzondering registreren
category: linux
subcategory: Patchbeheer
description: Documenteert waarom reboot wordt uitgesteld en wanneer reguliere kernelupgrade alsnog moet plaatsvinden.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, kernel, livepatch]
tags: [livepatch, exception, patching]
status: general
source: Canonical Livepatch documentation | https://ubuntu.com/security/livepatch | general | 2026-12-01
---
## Tijdelijke uitzondering

Noteer hostgroep, kernel, livepatch provider, actieve patchstatus, reden dat reboot wordt uitgesteld, workload owner, compensatiemaatregel, goedkeurder en einddatum.

Noem welke advisory wel/niet gedekt is en wat de resterende exposure is. Livepatch kan bepaalde fixes dekken maar vervangt geen lifecycle- of moduleupdate.

Plan reguliere reboot en upgrade zodra venster beschikbaar is. Na uitvoering controleer active kernel en sluit de uitzondering met bewijs.

---
id: linux-ops-host-reachability-monitoring-gap
title: Monitoringgat bij Linux-host bereikbaarheidsverlies vastleggen
category: linux
subcategory: Monitoring
description: Scheidt host down, netwerkpadfout en monitoring-agentuitval in een incidentrecord.
kind: troubleshooting
platform: Linux
difficulty: gemiddeld
tech: [Linux, monitoring, networking]
tags: [monitoring, reachability, incident]
status: general
source: NIST SP 800-92 log management | https://csrc.nist.gov/pubs/sp/800/92/final | general | 2026-12-01
---
## Monitoringpad nalopen

Wanneer monitoring hostverlies meldt, vergelijk ICMP/TCP probe, agent heartbeat, hypervisor status, switchport en out-of-band console. Noteer welke systemen nog bereikbaar zijn.

Een ping failure bewijst niet dat host down is; ICMP kan geblokkeerd zijn. Een agent missing kan alleen agent- of collectoruitval betekenen.

Houd tijdstempel, probe target en route bij en escaleer naar het juiste netwerk/platformteam. Herstart de host pas na console- en business impactcontrole.

---
id: linux-ops-maintenance-reboot-approval
title: Productie-Linux reboot autorisatie en verificatie vastleggen
category: linux
subcategory: Changebeheer
description: Borgt owner acceptance, open sessies, clusterstatus en post-boot health checks.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, change management]
tags: [reboot, approval, validation]
status: general
source: NIST SP 800-128 configuration management | https://csrc.nist.gov/pubs/sp/800/128/upd1/final | general | 2026-12-01
---
## Rebootrecord

Noteer change-ID, doel, host/cluster, reden, owner approval, impact, backup status, quorum/HA status, consoletoegang, reboot window en rollback contact.

Pre-checks omvatten open transactions, storage health, replication lag, monitoring, package state en actieve sessies. Post-checks omvatten kernelversie, services, logs, network, backups en application acceptance.

Stop als cluster quorum, data consistency of recovery route onzeker is. Sluit change pas na monitoringperiode en owner sign-off.

---
id: linux-ops-service-dependency-map
title: Linux-serviceafhankelijkheden in een beheerkaart vastleggen
category: linux
subcategory: Documentatie
description: Legt DNS, storage, identity, network, secrets en upstream services vast voor incidentdiagnose.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, architecture, operations]
tags: [dependencies, service-map, documentation]
status: general
source: NIST SP 800-128 configuration management | https://csrc.nist.gov/pubs/sp/800/128/upd1/final | general | 2026-12-01
---
## Kaartvelden

Registreer service owner, host group, unit/container, listening ports, DNS names, routes, identity provider, secrets dependency, mounts, database, upstream/downstream services, health checks en alert routing.

Classificeer data en markeer single points of failure. Noteer dependencies die tijdens boot of backup nodig zijn en contactpunten voor elk platform.

Valideer kaart bij migratie, major release en incident. Verouderde dependency map kan verkeerde escalatie of onveilige recovery veroorzaken.

---
id: linux-ops-patch-reboot-communication
title: Linux-patch- en rebootcommunicatie aan gebruikers opstellen
category: linux
subcategory: Communicatie
description: Bevat impact, venster, onderbreking, updatefrequentie en herstelstatus voor stakeholders.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, change management]
tags: [patching, reboot, communication]
status: general
source: NIST SP 800-128 configuration management | https://csrc.nist.gov/pubs/sp/800/128/upd1/final | general | 2026-12-01
---
## Berichtinhoud

Vermeld host/service, reden van updates, gepland begin/einde en timezone, mogelijke onderbreking, gebruikersactie, contactkanaal en geplande statusupdates.

Na afloop meld je of reboot en health checks zijn geslaagd, welke issues nog openstaan en wanneer service owner acceptatie wordt bevestigd. Gebruik alleen geverifieerde status.

Bij uitloop benoem je nieuwe tijdlijn en besluitroute. Gebruik businessimpact in begrijpelijke taal en vermijd onnodige technische details.

---
id: linux-ops-dns-change-record
title: Linux-host DNS-wijziging met impact en validatie registreren
category: linux
subcategory: Changebeheer
description: Verbindt resolverwijziging aan interface, VPN, search domains en applicatietests.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, DNS, NetworkManager]
tags: [dns-change, resolver, validation]
status: general
source: systemd-resolved documentation | https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html | general | 2026-12-01
---
## Changevelden

Noteer host/interface, huidige en gewenste DNS servers, search domains, split-DNS routes, configuratiebron, change-id, owner, timing en rollbackwaarden.

Test interne en externe namen, A/AAAA, application resolver en VPN scenario. Leg TTL en resolver caching mee vast. Controleer dat secrets of interne namen niet in publiek bericht komen.

Na wijziging verifieer je effectieve resolverstatus, route en service health en werk je inventaris bij.

---
id: linux-ops-storage-expansion-record
title: Linux-storage-uitbreiding met block-, LVM- en filesystemstappen registreren
category: linux
subcategory: Changebeheer
description: Houdt device-identiteit en volgorde bij zodat uitbreiding de juiste laag en mount raakt.
kind: template
platform: Linux
difficulty: gevorderd
tech: [Linux, LVM, filesystems]
tags: [storage, resize, change]
status: general
source: LVM2 documentation | https://sourceware.org/lvm2/ | general | 2026-12-01
---
## Uitbreidingsrecord

Leg storage ticket, device WWN/UUID, huidige grootte, host, multipath/RAID status, PV/VG/LV, filesystem, mountpoint, backup, maintenance window en recovery route vast.

Noteer stappen in volgorde: platform capacity, device rescan, PV/LV resize, filesystem growth, verification. Niet ieder filesystem kan online worden vergroot; controleer de lokale documentatie.

Stop bij onbekende device-identiteit of I/O errors. Na uitbreiding controleer `lsblk`, LVM, `df`, filesystem logs en applicatie write.

---
id: linux-ops-app-owner-log-request
title: Applicatie-eigenaar gericht Linux-logverzoek sturen
category: linux
subcategory: Servicedesk
description: Vraagt tijdvenster, request-id en foutscenario zonder onnodige volledige logdump.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, logging, service desk]
tags: [logs, escalation, privacy]
status: general
source: NIST SP 800-92 log management | https://csrc.nist.gov/pubs/sp/800/92/final | general | 2026-12-01
---
## Verzoek structureren

Vraag om service, host/environment, UTC-tijdvenster, request/correlation ID, fouttekst, impact, eerste waarneming en recente deploy/change. Vraag alleen de logregels rond het event die voor diagnose nodig zijn.

Geef aan dat tokens, wachtwoorden, persoonsgegevens en payloaddata moeten worden geredigeerd. Verwijs naar de goedgekeurde veilige uploadlocatie.

Benoem hoe en wanneer het team de logs verwerkt en welke eigenaar ze ontvangt. Vraag de application owner om een healthcheck of reproduceerstap waar veilig.

---
id: linux-ops-incident-severity-evidence
title: Severity en bewijskwaliteit bij Linux-incidentrapport onderscheiden
category: linux
subcategory: Incidentmanagement
description: Scheidt impactclassificatie van zekerheid over root cause en voorkomt te stellige rapportage.
kind: concept
platform: Linux IT-beheer
difficulty: beginner
tech: [Linux, incident management]
tags: [severity, evidence, reporting]
status: general
source: NIST SP 800-61 incident handling | https://csrc.nist.gov/pubs/sp/800/61/r2/final | general | 2026-12-01
---
## Feit en hypothese

Incident severity beschrijft impact, urgentie en scope volgens organisatiebeleid; bewijskwaliteit beschrijft hoe zeker de technische verklaring is. Een hoge impact kan samengaan met onzekere oorzaak.

Rapporteer geobserveerde signalen, tijdlijn, betrokken systemen, gebruikersimpact, onzekerheden en volgende veilige stap. Label hypotheses expliciet en vermeld welk bewijs ze zou bevestigen of ontkrachten.

Herclassificeer als scope of impact verandert. Escalatie naar security of platform owner moet gebeuren volgens drempel, niet pas na volledige root-cause analyse.

---
id: linux-ops-root-cause-timeline-template
title: Linux-incidenttijdlijn met clock drift en bronverwijzing opstellen
category: linux
subcategory: Incidentmanagement
description: Registreert event, timezone, bron, operator en confidence voor analyse over meerdere systemen.
kind: template
platform: Linux IT-beheer
difficulty: gemiddeld
tech: [Linux, logging, incident response]
tags: [timeline, incident, evidence]
status: general
source: NIST SP 800-86 | https://csrc.nist.gov/pubs/sp/800/86/final | general | 2026-12-01
---
## Tijdlijnkolommen

Gebruik UTC-tijd, bronhost, log/tool, event, actor indien vastgesteld, correlation ID, timezone/clock offset, bewijslink en confidence. Behoud originele lokale timestamps naast genormaliseerde tijden.

Noteer clock drift en tijdsyncstatus. Verschillende hosts kunnen events in afwijkende volgorde tonen als klokken niet gelijklopen.

Scheid feit, interpretatie en vervolgstap. Verander originele logs niet; analyseer een kopie en voeg bronhash toe waar de procedure dat vraagt.

---
id: linux-ops-automation-change-review
title: Linux-automationwijziging peer reviewen vóór productie
category: linux
subcategory: Changebeheer
description: Reviewt target scope, idempotentie, privileges, secrets, rollback en foutafhandeling.
kind: procedure
platform: Linux beheer
difficulty: gemiddeld
tech: [Linux, automation, code review]
tags: [automation, review, production]
status: general
source: Ansible best practices | https://docs.ansible.com/ansible/latest/tips_tricks/ansible_tips_tricks.html | general | 2026-12-01
---
## Reviewchecklist

Controleer exact target, inventory/limit, privilege escalation, secret handling, idempotentie, check-mode beperkingen, retries, timeouts, failure behavior, logging en rollback.

Zoek naar wildcard/destructieve acties, onveilige shell interpolation en brede filesystempaden. Review diff en tests op staging met productieachtige variabelen.

Plan canary of batchrollout met health gates. Leg reviewer, commit/version, approved scope en stopcriteria vast. Een geslaagde syntaxcheck is niet gelijk aan operationele goedkeuring.

---
id: linux-ops-rollback-package-compatibility
title: Pakketrollback-impact en downgradebeschikbaarheid beoordelen
category: linux
subcategory: Patchbeheer
description: Controleert database-schema, dependencies en repositorybeschikbaarheid vóór een downgrade.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, package management]
tags: [rollback, downgrade, updates]
status: general
source: DNF command reference | https://dnf.readthedocs.io/en/latest/command_ref.html | general | 2026-12-01
---
## Rollbackplan valideren

Een downgrade is niet altijd compatibel met configuratie of database schema dat door de nieuwere versie is aangepast. Controleer package availability, dependency graph, data migration en vendor rollback support.

Maak eerst een consistente backup of snapshot en test restore. Bevestig welke versie op mirror beschikbaar is en of repo metadata die behoudt.

Voer rollback in een gecontroleerd venster uit met application owner. Na downgrade controleer je data integrity, service health en security advisories. Documenteer waarom upgrade opnieuw wordt ingepland.

---
id: linux-ops-runbook-command-output-redaction
title: Commandoutput redigeren vóór delen met leverancier
category: linux
subcategory: Servicedesk
description: Voorkomt dat credentials, persoonsgegevens en interne topologie onbedoeld worden meegestuurd.
kind: procedure
platform: Linux
difficulty: beginner
tech: [Linux, support, privacy]
tags: [redaction, support, privacy]
status: general
source: NIST SP 800-92 log management | https://csrc.nist.gov/pubs/sp/800/92/final | general | 2026-12-01
---
## Voor verzending controleren

Bekijk commandoutput op usernames, interne IP's, hostnames, tokens, cookies, certificate paths, home directories en persoonsgegevens. Deel alleen de regels die het supportprobleem helpen verklaren.

Gebruik een goedgekeurde uploadlocatie met beperkte toegang en bewaartermijn. Verander de originele evidence niet; maak een aparte redacted kopie en registreer welke velden zijn verwijderd.

Stuur nooit private keys, passwords of volledige environment dumps zonder expliciete securityprocedure. Vraag leverancier om een minimale reproduceerstap en gewenste data scope.

---
id: linux-ops-support-bundle-size-scope
title: Linux-supportbundle op scope en gevoelige data beperken
category: linux
subcategory: Servicedesk
description: Controleert wat een diagnostiekbundel bevat en voorkomt onnodige systeemprestatie- of privacy-impact.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, support, logs]
tags: [support-bundle, privacy, diagnostics]
status: general
source: Red Hat sos report documentation | https://access.redhat.com/solutions/3592 | general | 2026-12-01
---
## Bundelreview

Controleer supportbundle-tool, versie, scope en beschikbare plugins voordat je een rapport genereert. Bundels kunnen logs, config, hostnames, IP's en mogelijk secrets bevatten.

Beperk tot relevante tijd, componenten en host. Beoordeel CPU, disk en data-volume op productie. Sla output op in restricted storage en scan/redigeer volgens policy.

Noteer ticketnummer, bundle hash, tijd, operator, recipient en expiry. Gebruik geen publieke paste site of persoonlijke cloudopslag.

---
id: linux-ops-bmc-console-evidence-request
title: BMC- of hypervisorconsoledata voor Linux-storing aanvragen
category: linux
subcategory: Servicedesk
description: Vraagt om power, reset en hardware events als SSH en hostlogs ontbreken.
kind: template
platform: Linux server
difficulty: beginner
tech: [Linux, BMC, virtualization]
tags: [console, bmc, escalation]
status: general
source: Redfish specification | https://redfish.dmtf.org/ | general | 2026-12-01
---
## Gegevensverzoek

Vraag asset/host ID, datacenter of cloud region, tijdvenster in UTC, power state, reset/watchdog events, hardware alarms, hypervisor events en consolebeeld van de fout.

Vermeld wie consoletoegang heeft en of data binnen het incidentkanaal blijft. Screen captures kunnen hostnamen en IP's tonen; beperk toegang.

Vraag geen firmwarewijziging of power cycle uit te voeren voordat de incident lead impact en evidence heeft beoordeeld.

---
id: linux-ops-dhcp-network-escalation-record
title: DHCP- en switchgegevens bij Linux-hostnetwerkstoring vastleggen
category: linux
subcategory: Servicedesk
description: Maakt netwerkescalatie controleerbaar met MAC, VLAN, lease, gateway en tijdstempel.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, DHCP, switching]
tags: [network, dhcp, escalation]
status: general
source: ISC DHCP documentation | https://kb.isc.org/docs/isc-dhcp-44-manual-pages-dhcpdconf | general | 2026-12-01
---
## Escalatievelden

Registreer asset, NIC/MAC, interface, VLAN/portgroup, IP/prefix, DHCP lease start/expiry, gateway, DNS, switchpoort, link state, fouttijd en scope van andere getroffen hosts.

Redigeer gevoelige managementadressen als het ticket buiten netwerkteam zichtbaar is. Vraag om switchport errors, DHCP logs en recent VLAN/port changes.

Test alleen geautoriseerde reconnects. Een lease renew kan SSH verliezen; zorg voor consoletoegang of change window.

---
id: linux-ops-dns-change-escalation-record
title: DNS-storing naar resolverbeheer escaleren met reproduceerbare query
category: linux
subcategory: Servicedesk
description: Levert naam, recordtype, resolver, responsecode, TTL en netwerkcontext aan het DNS-team.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, DNS, dig]
tags: [dns, escalation, query]
status: general
source: BIND 9 dig manual | https://bind9.readthedocs.io/en/latest/manpages.html#dig-dns-lookup-utility | general | 2026-12-01
---
## Queryinformatie

Escalatie bevat volledige domeinnaam, recordtype, bronhost/netwerk, resolver IP, UTC-tijd, response code, answer/authority section, TTL, verwachte uitkomst en applicatie-impact.

Vergelijk met een tweede goedgekeurde resolver en vermeld of query via VPN, split DNS of lokaal cachepad liep. Redigeer interne namen wanneer nodig.

Vermijd brede cache flush of resolv.conf-edit als eerste stap. DNS-team kan met deze informatie authoritative zone, delegation, resolver cache en recent change onderzoeken.

---
id: linux-ops-kernel-panic-vendor-escalation
title: Kernelpanic voor hardware- of distributieleverancier documenteren
category: linux
subcategory: Servicedesk
description: Verzamelt kernel, taint, crashdump, hardware-ID en reproduceercontext voor een supportcase.
kind: template
platform: Linux
difficulty: gevorderd
tech: [Linux, kernel, hardware]
tags: [kernelpanic, vendor-support, evidence]
status: general
source: Linux kernel reporting bugs documentation | https://docs.kernel.org/admin-guide/reporting-issues.html | general | 2026-12-01
---
## Supportpakket

Noteer kernel release, distro/package version, taintwaarde, crashtijd UTC, workload, recent changes, hardware IDs, hypervisor/firmware, reproducerbaarheid en beschikbare vmcore/kdump.

Volg privacy- en evidencebeleid voor dumpbestanden. Core dumps kunnen process memory bevatten; upload alleen naar approved vendor portal met case access.

Vermeld welke mitigatie is ingezet en of de host opnieuw is gestart. Behoud vorige kernel en configuratie totdat root cause is bevestigd.

---
id: linux-ops-mount-request-template
title: Nieuwe Linux-filesystemmount als service request specificeren
category: linux
subcategory: Servicedesk
description: Vraagt doel, capaciteit, protocol, data-classificatie, eigenaar en recovery-eisen vóór storageprovisioning.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, storage, service desk]
tags: [mount-request, storage, requirements]
status: general
source: Linux man-pages project fstab | https://man7.org/linux/man-pages/man5/fstab.5.html | general | 2026-12-01
---
## Aanvraagvelden

Vraag hostgroep, mountpoint, block/NFS/CIFS type, benodigde capaciteit, growth, performance, data class, access groups, encryption, backup, retention, availability en owner.

Leg vast of mount boot-critical is, hoe credentials worden beheerd en welk downtimevenster geldt. Voor network mounts ook server/export en DNS dependency.

Vraag applicatie-eigenaar om restoretest en capacity target. Provision geen filesystem op basis van alleen een directorynaam.

---
id: linux-ops-system-account-request
title: Linux-serviceaccountaanvraag met UID, shell en secretbeheer structureren
category: linux
subcategory: Servicedesk
description: Legt least privilege, eigenaarschap en lifecycle vast voor een niet-interactief serviceaccount.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, identity, security]
tags: [service-account, request, least-privilege]
status: general
source: NIST SP 800-53 account management | https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final | general | 2026-12-01
---
## Aanvraagvelden

Registreer applicatie/service, business owner, technische contactpersoon, hostgroep, benodigde groepen, filesystempaden, loginbehoefte, shell, sudo-command scope, secret store, expiry/review datum en monitoring.

Gebruik non-login shell waar passend en vermijd gedeelde persoonlijke accounts. Leg credential rotatie en offboarding vast.

Review least privilege met service owner en security. Test dat de dienst kan starten zonder root en zonder extra groepsrechten.

---
id: linux-ops-linux-service-restart-request
title: Linux-serviceherstartverzoek met impact en health check specificeren
category: linux
subcategory: Servicedesk
description: Vraagt reden, service owner, active transactions en post-restart acceptatie vóór een productieherstart.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, systemd, service desk]
tags: [restart, service-request, validation]
status: general
source: systemctl manual | https://www.freedesktop.org/software/systemd/man/latest/systemctl.html | general | 2026-12-01
---
## Verzoek beoordelen

Vraag service/host, incident of change ID, symptoom, impact, huidige status/logs, reden dat restart nodig is, service owner, downtime, open transacties en afhankelijkheden.

Definieer precheck, stop criteria, rollback en post-restart health check. Een restart kan actieve sessies of data jobs beëindigen.

Laat owner de functionaliteit accepteren en controleer logs/monitoring na afloop. Documenteer starttijd en resultaat.

---
id: linux-ops-packet-capture-request-scope
title: Packet-captureaanvraag scope en bewaartermijn vastleggen
category: linux
subcategory: Servicedesk
description: Beperkt capture tot relevante interfaces, adressen, duur en payload voor diagnose.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, tcpdump, privacy]
tags: [pcap, request, privacy]
status: general
source: tcpdump manual | https://www.tcpdump.org/manpages/tcpdump.1.html | general | 2026-12-01
---
## Captureplan

Registreer incident-ID, host/interface, bron/destination, protocol/port, start/stop UTC, packet/byte limit, snaplen, opslaglocatie, owner en beoogde analyse.

Beoordeel privacy, credentials en payloadgevoeligheid. Capture alleen goedgekeurde endpoints en sla pcap op in restricted encrypted storage met retention.

Leg vast wie toegang kreeg en verwijder artefacten na bewaartermijn. Voor brede capture is expliciete approval nodig van incident/security owner.

---
id: linux-ops-certificate-renewal-request
title: TLS-certificaatvernieuwingsaanvraag volledig maken
category: linux
subcategory: Servicedesk
description: Vraagt SANs, terminator, key ownership, validation method en reload-test voor certificate change.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, TLS, service desk]
tags: [certificate, renewal, request]
status: general
source: Let's Encrypt documentation | https://letsencrypt.org/docs/ | general | 2026-12-01
---
## Aanvraaggegevens

Registreer domeinen/SANs, service owner, host/load balancer, issuer, huidige expiry, private-keybeheer, ACME validation type, DNS owner, change window, reload action en rollback.

Vraag bevestiging dat alle endpoints de nieuwe chain ontvangen en welke clients compatibiliteit vereisen. Private keys gaan niet in het ticket.

Test in staging of renewal dry run waar passend. Na wijziging controleert eigenaar hostname, chain, expiry en applicatiehealth.

---
id: linux-ops-firewall-exception-request
title: Linux-hostfirewalluitzondering met minimale flow beschrijven
category: linux
subcategory: Servicedesk
description: Structureert source, destination, protocol, port, direction, duration en service owner.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, firewall, service desk]
tags: [firewall, request, least-privilege]
status: general
source: firewalld documentation | https://firewalld.org/documentation/ | general | 2026-12-01
---
## Flowgegevens

Vraag bron CIDR, bestemming host/interface, protocol, poort, richting, applicatie, omgeving, reden, data classification, owner, begin/einddatum en health test.

Vermijd “open alles tussen servers”. Beperk uitzonderingen tot de minimale flow en controleer IPv4/IPv6, NAT en zone. Leg cleanup datum vast.

Na goedkeuring test je vanuit de bedoelde bron, controleer counters/logs en verwijder de tijdelijke regel op einddatum.

---
id: linux-ops-disk-cleanup-owner-approval
title: Diskcleanupverzoek met eigenaar en retentiecheck afhandelen
category: linux
subcategory: Servicedesk
description: Voorkomt dat logs, cache of businessdata zonder eigenaar en bewaarbeleid worden verwijderd.
kind: procedure
platform: Linux
difficulty: beginner
tech: [Linux, storage, service desk]
tags: [disk-cleanup, retention, approval]
status: general
source: GNU Coreutils du documentation | https://www.gnu.org/software/coreutils/manual/html_node/du-invocation.html | general | 2026-12-01
---
## Voor cleanup

Identificeer mount, groeiende paden, file owner, data classification, service dependency, backup/retention en gewenste recovery. Vraag data-eigenaar expliciete approval voor verwijdering.

Beoordeel open deleted files, quotas, snapshots en caches. Gebruik geen brede `rm -rf` op basis van `du`-output zonder reviewed path list.

Voer beperkte cleanup uit met logging. Controleer `df`, inodes, applicatiehealth en of data binnen retentie blijft. Leg verwijderde categorieën en operator vast.

---
id: linux-ops-root-password-reset-request
title: Linux-rootcredentialreset via gecontroleerd herstelproces aanvragen
category: linux
subcategory: Servicedesk
description: Borgt identity check, console route, approval, audit en secret rotation bij noodreset.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, privileged access, service desk]
tags: [root-password, recovery, audit]
status: general
source: NIST SP 800-53 emergency access | https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final | general | 2026-12-01
---
## Identiteit en herstel

Verifieer assetowner, business impact, change/incident approval, toegangsroute en reden dat reguliere named admin accounts niet werken. Gebruik console of approved privileged access workflow.

Wissel credentials via secure channel of PAM en registreer operator, tijd, approver en sessie. Deel root-wachtwoord niet in ticket of chat.

Na toegang herstel je named admin routes, roteer je tijdelijke credential volgens beleid en review je relevante logs. Test toegang en sluit verzoek na owner bevestiging.

---
id: linux-ops-linux-user-lockout-intake
title: Linux-accountlockoutmelding met identitybron onderzoeken
category: linux
subcategory: Servicedesk
description: Onderscheidt lokale expiry, directory lockout, SSH-policy en applicatiecredentialproblemen.
kind: troubleshooting
platform: Linux
difficulty: beginner
tech: [Linux, PAM, identity]
tags: [account-lockout, intake, troubleshooting]
status: general
source: Linux-PAM documentation | https://linux-pam.org/Linux-PAM-html/ | general | 2026-12-01
---
## Intakevragen

Vraag username (via veilig ticketveld), host, loginmethode, fouttekst, laatste succesvolle login, tijdzone, VPN/network scope en of andere users geraakt zijn.

Controleer accountbron, `getent`, account expiry, PAM/SSSD logs en SSH server policy. Reset geen password of lockout voordat identiteit en centrale policy bekend zijn.

Escalatie naar directorybeheer vereist timestamp, host en authentication service. Deel geen password, MFA code of private key.

---
id: linux-ops-ssh-access-request
title: SSH-toegangsaanvraag met bronnetwerk en accountscope beoordelen
category: linux
subcategory: Servicedesk
description: Vraagt doelhosts, named user, key/MFA, source network, duur en approval vóór firewall- of accountwijziging.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, OpenSSH, access management]
tags: [ssh-access, request, security]
status: general
source: OpenSSH manual | https://www.openssh.com/manual.html | general | 2026-12-01
---
## Aanvraagvelden

Noteer persoon/identity, doelhostgroep, business reason, source VPN/bastion, authentication method, privilege, owner approval, startdatum, expiry en support contact.

Gebruik named accounts en managed SSH keys; geen persoonlijke key delen. Controleer AllowGroups, host firewall en network ACL als aparte lagen.

Na toekenning test je alleen benodigde hosts en rechten. Stel expiry of access review in en trek toegang in bij rolwijziging.

---
id: linux-ops-cpu-high-ticket-intake
title: Hoge CPU-melding op Linux met workloadscope intake
category: linux
subcategory: Servicedesk
description: Vraagt duur, impact, proces, CPU-limit en recente change om incidenttriage te versnellen.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, performance, service desk]
tags: [cpu, intake, performance]
status: general
source: Linux man-pages project top | https://man7.org/linux/man-pages/man1/top.1.html | general | 2026-12-01
---
## Intakegegevens

Vraag host/service, begin/eindtijd, latency impact, affected users, deployment/change, CPU charts, process/cgroup, vCPU count en container limits.

Vraag korte read-only snapshots, geen continue profiler of restart zonder approval. Vermeld timezone en of probleem reproduceerbaar is.

Correlleer CPU, run queue, I/O wait, steal time en application metrics. Escaleer naar workload owner met scope en meetvenster.

---
id: linux-ops-memory-high-ticket-intake
title: Geheugendrukmelding op Linux met OOM- en cgroupcontext intake
category: linux
subcategory: Servicedesk
description: Verzamelt host memory, swap, OOM events, cgroup limits en proces voor gerichte escalatie.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, memory, service desk]
tags: [memory, oom, intake]
status: general
source: Linux kernel cgroup v2 documentation | https://docs.kernel.org/admin-guide/cgroup-v2.html | general | 2026-12-01
---
## Intakegegevens

Vraag host, workload, tijdvak UTC, user impact, memory/swap trend, OOM messages, cgroup/container limits, recent deploy en restart history.

Bewaar logs vóór restart als incidentprocedure dat vereist. Redigeer process args of environ die secrets kunnen bevatten.

Verdeel escalatie tussen host/platform owner en application owner. Een hoge memory percentage zonder pressure of impact hoeft niet zelfstandig een incident te zijn.

---
id: linux-ops-filesystem-readonly-ticket-intake
title: Read-only filesystemticket met storagecontext intake
category: linux
subcategory: Servicedesk
description: Vraagt mount, device, kernel errors, storage laag en recente acties vóór recovery.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, filesystems, service desk]
tags: [filesystem, readonly, storage]
status: general
source: Linux kernel filesystem documentation | https://docs.kernel.org/filesystems/ | general | 2026-12-01
---
## Intakegegevens

Registreer host, mountpoint, filesystemtype, device UUID/WWN, eerste fouttijd, impact, kernelmeldingen, storage backend, recent snapshot/resize en backupstatus.

Vraag of writes nog lopen en welke applicaties de mount gebruiken. Instrueer geen remount read-write of fsck voordat storage owner de foutlaag beoordeeld heeft.

Escalatie bevat read-only commando-output en UTC timestamps. Bij I/O errors eerst storage pad stabiliseren en data beschermen.

---
id: linux-ops-certificate-expiry-ticket-intake
title: Certificate-expiratie ticket met juiste TLS-terminator intake
category: linux
subcategory: Servicedesk
description: Identificeert domein, endpoint, SAN, expiry, load balancer en renewal owner.
kind: template
platform: Linux
difficulty: beginner
tech: [TLS, certificates, service desk]
tags: [certificate, expiry, intake]
status: general
source: OpenSSL x509 manual | https://docs.openssl.org/3.5/man1/openssl-x509/ | general | 2026-12-01
---
## Intakegegevens

Vraag hostname, port, client network, observed certificate expiry/issuer, TLS terminator, affected services, first failure time, renewal owner en recent DNS/proxy changes.

Gebruik veilige TLS-inspectie; vraag geen private key. Vergelijk meerdere load balancer nodes en container replicas waar relevant.

Bepaal of renewal, chain deployment, DNS validation of clock skew het probleem vormt. Escaleer naar PKI- of service owner met deadline en impact.

---
id: linux-ops-package-update-failure-intake
title: Linux-pakketupdatefout met repository en signing context intake
category: linux
subcategory: Servicedesk
description: Verzamelt distributie, package manager, exacte fout, repository en klok vóór herstelpoging.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, APT, DNF]
tags: [package-update, repository, intake]
status: general
source: Debian apt-get manual | https://manpages.debian.org/apt-get | general | 2026-12-01
---
## Intakegegevens

Vraag OS/release, package manager/version, exact error, repository ID/URL, timestamp, proxy, disk space, recent key rotation en of andere hosts geraakt zijn.

Vraag read-only package policy en logs via veilig kanaal. Instrueer niet om signature checks uit te schakelen of lockfiles te verwijderen.

Classificeer als repo reachability, DNS/TLS, signing key, dependency conflict, disk space of package database state. Escaleer met bewijs en change window.

---
id: linux-ops-service-failed-intake
title: Linux-service startfout met systemd-unit en exitstatus intake
category: linux
subcategory: Servicedesk
description: Verzamelt effectieve unit, MainPID, exit status, dependency en tijdvenster voor escalatie.
kind: template
platform: Linux met systemd
difficulty: beginner
tech: [systemd, Linux, service desk]
tags: [service-failure, intake, logs]
status: general
source: systemctl manual | https://www.freedesktop.org/software/systemd/man/latest/systemctl.html | general | 2026-12-01
---
## Intakegegevens

Registreer host, unitnaam, exact foutmoment in UTC, `systemctl status`, `Result`, `ExecMainStatus`, laatste logs, recent config/deploy en business impact.

Vraag of service stateless of stateful is en welke dependencies actief moeten zijn. Laat restart achterwege totdat owner of incidentprocedure toestemming geeft.

Escalatie moet onderscheid maken tussen syntax, permissions, dependency, port conflict, resource limit en applicatie error. Redigeer secrets uit unit/environment output.

---
id: linux-ops-ssh-hostkey-alert-intake
title: SSH-hostkey-alert als securityvraag intake behandelen
category: linux
subcategory: Servicedesk
description: Vraagt fingerprint, host rebuild/change en trusted verification voordat known_hosts wordt aangepast.
kind: procedure
platform: Linux en OpenSSH
difficulty: beginner
tech: [OpenSSH, security, service desk]
tags: [hostkey, ssh, intake]
status: general
source: OpenSSH ssh-keygen manual | https://man.openbsd.org/ssh-keygen | general | 2026-12-01
---
## Eerst identiteit controleren

Vraag hostname, port, observed fingerprint, client network, time, recent host rebuild/IP change en of andere admins dezelfde melding zien. Gebruik een trusted console of CMDB source om de nieuwe fingerprint te verifiëren.

Adviseer niet om `known_hosts` entry direct te verwijderen. Een onverwachte mismatch kan een verkeerd endpoint of interception zijn.

Na verificatie update je alleen de betreffende hostentry, documenteer je de change en test je verbinding. Bij onverklaarde mismatch escaleer naar security.

---
id: linux-ops-storage-latency-ticket-intake
title: Linux-storage-latencyticket met device en workload intake
category: linux
subcategory: Servicedesk
description: Verzamelt mount, device mapping, latency trend, queue en applicatieimpact.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, iostat, storage]
tags: [storage-latency, intake, performance]
status: general
source: sysstat iostat manual | https://man7.org/linux/man-pages/man1/iostat.1.html | general | 2026-12-01
---
## Intakegegevens

Registreer host, mount, block device/WWN, filesystem, storage backend, starttijd, latency/throughput trend, affected process, application impact en recent snapshot/backup.

Vraag `iostat`, kernel I/O errors en platform storage telemetry over dezelfde UTC-periode. Houd rekening met virtualized storage en multipath.

Voer geen filesystem repair of queue tuning uit voordat storage owner de backend heeft beoordeeld. Escaleer severity op basis van data availability en service impact.

---
id: linux-ops-dns-cache-flush-request
title: DNS-cacheflushverzoek op Linux op noodzaak en scope beoordelen
category: linux
subcategory: Servicedesk
description: Voorkomt cacheflush als algemene oplossing voordat resolverlaag en stale record zijn vastgesteld.
kind: procedure
platform: Linux
difficulty: beginner
tech: [Linux, DNS, service desk]
tags: [dns-cache, flush, request]
status: general
source: systemd-resolved manual | https://www.freedesktop.org/software/systemd/man/latest/resolvectl.html | general | 2026-12-01
---
## Eerst cachelaag bepalen

Vraag hostname, recordtype, resolver, netwerk/VPN, expected answer, observed TTL, client/app scope en recente DNS change. Bepaal of cache bij systemd-resolved, nscd, app of upstream resolver zit.

Vergelijk resolverantwoord met authoritative bron voordat cache wordt geleegd. Een flush kan bewijs wegnemen en verhelpt geen foutief record of delegation.

Als flush goedgekeurd wordt, beperk die tot de relevante cache/service, noteer tijd en test daarna met `getent` en applicatie. Escaleer centrale recordwijziging naar DNS-team.

---
id: linux-ops-sudo-access-request-review
title: sudo-toegangsaanvraag met taak en command scope reviewen
category: linux
subcategory: Servicedesk
description: Vraagt concrete beheeractie, duur, eigenaar en test voordat sudo privileges worden verleend.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, sudo, service desk]
tags: [sudo-request, privilege, intake]
status: general
source: sudoers manual | https://man7.org/linux/man-pages/man5/sudoers.5.html | general | 2026-12-01
---
## Aanvraagvelden

Registreer account, hostgroep, taak, exacte commando's, argumenten, frequentie, duur, data-impact, owner, approver en gewenste expiry.

Review of de actie met serviceaccount, delegated role of automation kan in plaats van shellroot. Controleer of toegestane executable scripts of editors kunnen starten.

Gebruik least privilege en `visudo`-validatie. Test als de gebruiker en voer periodieke access review uit.

---
id: linux-ops-package-install-request
title: Linux-softwareinstallatieaanvraag met bron en lifecycle beoordelen
category: linux
subcategory: Servicedesk
description: Vraagt business need, package source, version, license, dependencies en support owner.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, package management, service desk]
tags: [software-request, packages, governance]
status: general
source: Debian package management documentation | https://www.debian.org/doc/manuals/debian-handbook/sect.apt.en.html | general | 2026-12-01
---
## Aanvraagvelden

Vraag toepassing, owner, doelhostgroep, package/version, official repository/source, license, data classification, network access, service dependencies, update cadence en uninstall plan.

Controleer signature, CVE lifecycle, supported OS en vendor support. Vermijd handmatige binary install zonder provenance en patchplan.

Test in staging en registreer approval, deployment method en monitoring. Houd owner verantwoordelijk voor updates of retirement.

---
id: linux-ops-remote-command-approval
title: Remote Linux-commanduitvoering op scope en toestemming controleren
category: linux
subcategory: Servicedesk
description: Borgt dat automation targetlijst, operator, privilege en outputopslag zijn beoordeeld vóór bulkuitvoering.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, SSH, automation]
tags: [remote-execution, approval, scope]
status: general
source: NIST SP 800-128 configuration management | https://csrc.nist.gov/pubs/sp/800/128/upd1/final | general | 2026-12-01
---
## Preflight

Controleer change ID, inventory snapshot, exacte hosts, command version, privileges, rate/concurrency, timeout, logging, secrets en rollback. Gebruik een canary host voordat een brede groep wordt geraakt.

Preview targetlijst en command effect. Destructieve acties vereisen expliciete owner approval en verified backup.

Na uitvoering reconcileer je success/failure per host, herhaal alleen idempotente acties en escaleer unreachable apart. Bewaar logs met secret redaction.

---
id: linux-ops-user-login-shell-request
title: Linux-login-shellwijziging met workloadimpact aanvragen
category: linux
subcategory: Servicedesk
description: Beoordeelt of interactieve shell voor een account nodig is en welk risico deze geeft.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, identity, shell]
tags: [login-shell, user-request, security]
status: general
source: Linux man-pages project shells | https://man7.org/linux/man-pages/man5/shells.5.html | general | 2026-12-01
---
## Aanvraagvelden

Vraag account, hostgroep, taak waarvoor shell nodig is, huidige shell, gewenste shell, owner, duur en of SFTP/automation geraakt wordt.

Gebruik een non-login serviceaccount voor automation als interactieve shell niet nodig is. Controleer approved shells en shell startup files.

Wijzig via identity management en test login plus bestaande jobs. Review toegang regelmatig en trek shell terug als rol eindigt.

---
id: linux-ops-account-expiry-exception
title: Tijdelijke accountvervaluitzondering met einddatum registreren
category: linux
subcategory: Servicedesk
description: Borgt owner approval, compensatiemaatregel en automatische herbeoordeling bij account-expiry override.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, identity, access management]
tags: [account-expiry, exception, security]
status: general
source: Linux man-pages project chage | https://man7.org/linux/man-pages/man1/chage.1.html | general | 2026-12-01
---
## Uitzondering vastleggen

Noteer account, host, oorspronkelijke expiry, reden, scope, owner, approver, start/einddatum, MFA/access route, monitoring en herstelactie.

Controleer of account lokaal of centraal beheerd wordt; lokale `chage`-wijziging geldt niet noodzakelijk voor LDAP/SSSD users. Verleng niet onbeperkt.

Plan automatische reminder vóór einddatum. Na afloop verifieer je dat de oorspronkelijke policy terug is en de toegang niet open blijft.

---
id: linux-ops-linux-hostname-change-request
title: Linux-hostnaamwijziging met DNS, certificates en clusterimpact aanvragen
category: linux
subcategory: Servicedesk
description: Inventariseert afhankelijkheden voordat een hostnaam wordt aangepast.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, DNS, identity]
tags: [hostname, request, change]
status: general
source: systemd hostnamectl manual | https://www.freedesktop.org/software/systemd/man/latest/hostnamectl.html | general | 2026-12-01
---
## Aanvraagvelden

Vraag huidige/nieuwe FQDN, asset ID, IPs, DNS/PTR owner, certificates, monitoring, backup, cluster membership, identity registration, applications en maintenance window.

Leg rollbacknaam en validatie vast. Hostname kan in logs, certificates, Kerberos, database replication en configuration management voorkomen.

Na change controleer je `hostnamectl`, resolver, monitoring, service health en inventaris. Voer productie rename alleen uit met dependency owners.

---
id: linux-ops-storage-snapshot-approval
title: Storage snapshotverzoek met consistentie en retentie beoordelen
category: linux
subcategory: Servicedesk
description: Vraagt workload quiesce, data owner, snapshot duur en cleanup deadline vóór momentopname.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, storage, backup]
tags: [snapshot, request, retention]
status: general
source: Linux kernel filesystem documentation | https://docs.kernel.org/filesystems/ | general | 2026-12-01
---
## Aanvraagvelden

Registreer volume, host, workload, owner, gewenste consistentie, quiesce methode, snapshot window, retentie, capaciteit en restore doel.

Beoordeel performance impact en snapshot chain/space growth. Een snapshot is geen vervanging voor onafhankelijke backup en kan door groei de productiepool vullen.

Definieer expiry en cleanup owner. Test restore en application consistency voordat snapshot als herstelpunt wordt geaccepteerd.

---
id: linux-ops-linux-firewall-change-validation
title: Hostfirewallwijziging valideren vanaf bron en doel
category: linux
subcategory: Changebeheer
description: Zorgt dat een toegestane flow end-to-end wordt getest en dat remote beheer behouden blijft.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, firewalld, nftables]
tags: [firewall, change, validation]
status: general
source: firewalld documentation | https://firewalld.org/documentation/ | general | 2026-12-01
---
## Validatiestappen

Bevestig source, destination, protocol, port, direction, zone/chain, IPv4/IPv6, permanence, owner en expiry. Houd console route open voor remote changes.

Preview huidige regels en noteer counters. Na change test vanuit de bedoelde bron én een niet-toegestane bron om least privilege te valideren.

Vergelijk runtime en persistent config; controleer logging en service listener. Ruim tijdelijke exception na afloop op en registreer resultaat.

---
id: linux-ops-vpn-route-request
title: Linux-VPN routeverzoek met prefix en split-tunnelreden indienen
category: linux
subcategory: Servicedesk
description: Vraagt destination CIDR, DNS, traffic direction, owner en conflictcheck bij tunnelroute.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, VPN, routing]
tags: [vpn, route-request, split-tunnel]
status: general
source: WireGuard quick start documentation | https://www.wireguard.com/quickstart/ | general | 2026-12-01
---
## Aanvraagvelden

Noteer user/hostgroep, VPN profile, destination prefix, service/ports, data class, business owner, DNS needs, local subnet conflicts, expected traffic and duration.

Beoordeel split tunnel versus full tunnel, DNS leak, route overlap en access control. Een route alleen verleent geen applicatieautorisatie.

Test vanaf een beheerde client, bevestig route selection en logging, en stel expiry/review in voor tijdelijke routes.

---
id: linux-ops-ca-certificate-trust-request
title: Nieuwe CA-trust op Linux aanvragen en valideren
category: linux
subcategory: Servicedesk
description: Verifieert CA-herkomst, scope, expiry, rotation en welke client trust store aangepast wordt.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, PKI, TLS]
tags: [ca, trust-store, request]
status: general
source: OpenSSL verification options | https://docs.openssl.org/3.5/man1/openssl-verification-options/ | general | 2026-12-01
---
## Aanvraaggegevens

Vraag CA subject/fingerprint, owner, business purpose, trust scope, certificate chain, expiry, renewal/rotation, target hosts/containers, application and rollback plan.

Verifieer root CA via onafhankelijk vertrouwd kanaal; accepteer geen certificaat uit een browser warning zonder controle. Leg vast welke OS/app trust store wordt gewijzigd.

Test alleen bedoelde hostname en client. Monitor expiry en verwijder trust wanneer de dependency eindigt.

---
id: linux-ops-host-security-exception-review
title: Linux-hardeningexception periodiek herbeoordelen
category: linux
subcategory: Beveiligingsbeheer
description: Koppelt uitzondering aan business need, compensatiemaatregel, eigenaar en vervaldatum.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, security, governance]
tags: [exception, hardening, review]
status: general
source: NIST SP 800-53 risk management | https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final | general | 2026-12-01
---
## Herbeoordelingsvelden

Leg control/baseline, host/workload, reden, risico, exposure, compensating controls, approver, owner, review date en remediation target vast.

Herbeoordeel bij applicatieversie, network exposure, threat change of nieuwe vendor support. Een exception zonder einddatum wordt technisch vaak permanent.

Na herstel bewijs je baseline compliance met scan/config diff en sluit de uitzondering. Verwijder tijdelijk firewall of privilege uitzonderingen.

---
id: linux-ops-container-image-retention
title: Containerimage-retentie en rollback-tag beleid bepalen
category: linux
subcategory: Containerbeheer
description: Zorgt voor reproduceerbare imageversies en gecontroleerde cleanup van niet langer benodigde lagen.
kind: reference
platform: Linux containers
difficulty: gemiddeld
tech: [Docker, OCI, operations]
tags: [images, retention, rollback]
status: general
source: Docker image documentation | https://docs.docker.com/reference/cli/docker/image/ | general | 2026-12-01
---
## Retentie en provenance

Pin productie naar digest of immutable tag volgens deploymentbeleid. Bewaar genoeg vorige releases voor rollback en incidentanalyse, samen met SBOM, build provenance en signature.

Ruim lokale images alleen op nadat container dependencies, cache en rollbackbehoefte zijn gecontroleerd. Gebruik niet automatisch brede prune op hosts met beheerimages.

Centrale registry-retentie moet deployment- en compliancebehoefte volgen. Test dat een rollbackimage nog beschikbaar en vertrouwd is.

---
id: linux-ops-container-image-signature
title: Containerimage-signature en herkomst vóór productie controleren
category: linux
subcategory: Containerbeveiliging
description: Verbindt image digest met vertrouwde publisher, buildpipeline en deployment approval.
kind: procedure
platform: Linux containers
difficulty: gevorderd
tech: [OCI, container security, Linux]
tags: [image-signature, supply-chain, deployment]
status: general
source: Sigstore Cosign documentation | https://docs.sigstore.dev/cosign/verify/ | general | 2026-12-01
---
## Artifact vertrouwen

Verifieer image digest, signature identity, issuer, provenance en registry voordat een container wordt uitgerold. Tags kunnen verplaatsbaar zijn; digest identificeert de bytes.

Gebruik de organisatiepolicy voor trusted identity en keyless/key-based signing. Controleer build workflow, repository en approval. Sla signing private keys op in goedgekeurde KMS/HSM.

Een geldige signature bewijst niet dat image veilig of vrij van kwetsbaarheden is. Combineer met vulnerability scan, SBOM, runtime policy en review.

---
id: linux-ops-service-dependency-health-order
title: Service readiness-volgorde en dependency health in runbook vastleggen
category: linux
subcategory: Documentatie
description: Documenteert welke dependencies eerst gezond moeten zijn en welke retries de applicatie zelf afhandelt.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, systemd, operations]
tags: [readiness, dependencies, runbook]
status: general
source: systemd.unit documentation | https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html | general | 2026-12-01
---
## Readinessrecord

Noteer service start trigger, required/wanted dependencies, ordering, database/DNS/storage checks, readiness endpoint, retry/backoff, timeout en failure escalation.

Leg uit welke dependencies optioneel zijn en wat degraded mode inhoudt. `After=` alleen garandeert geen dependency health; gebruik applicatiecheck en expliciete units.

Test koude start, dependency outage en recovery. Werk runbook bij na iedere architectuurwijziging.

---
id: linux-ops-runbook-recovery-decision-tree
title: Linux-serviceherstelboom met veilige stopmomenten ontwerpen
category: linux
subcategory: Documentatie
description: Maakt triage en escalation stap voor stap reproduceerbaar voordat restart of datawijziging plaatsvindt.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, troubleshooting, runbooks]
tags: [decision-tree, recovery, documentation]
status: general
source: NIST SP 800-61 incident handling | https://csrc.nist.gov/pubs/sp/800/61/r2/final | general | 2026-12-01
---
## Beslispunten

Begin met impact, scope, timestamps en observability. Voeg read-only checks toe voor unit status, logs, route, listener, storage, resource pressure en recent changes.

Markeer welke stap muterend/destructief is, wie approval geeft, welk onderhoudsvenster geldt en wanneer de operator moet stoppen en escaleren. Definieer rollback en health check.

Test elk pad met scenario's en review met service owner. Verwijder verouderde commands en documenteer ondersteunde OS-versies.

---
id: linux-ops-lifecycle-support-calendar
title: Linux-patch- en supportkalender per distributierelease beheren
category: linux
subcategory: Lifecyclebeheer
description: Verbindt release supportdatums, kernelupdates, maintenance windows en upgrade milestones.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, lifecycle, patch management]
tags: [support-calendar, eol, patches]
status: general
source: Ubuntu release cycle | https://ubuntu.com/about/release-cycle | general | 2026-12-01
---
## Kalenderitems

Registreer hostgroep, distributie/release, standard/extended support einddatum, kernel track, patch cadence, maintenance window, freeze periodes, app owner en upgrade target.

Maak reminders ruim vóór supportbeëindiging en koppel afhankelijkheden, hardware support en vendor contracten. Leg risicoacceptatie en exception expiry vast.

Werk kalender bij na nieuwe host deployments en major upgrades. Gebruik lifecycledata van de specifieke leverancier/release.

