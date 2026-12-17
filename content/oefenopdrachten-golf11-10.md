---
id: oefen-appdb-docker-image-bouwen
title: Oefenopdracht: Een eigen image bouwen met een Dockerfile en een versietag geven
category: oefenopdrachten
subcategory: containers
description: De student schrijft een Dockerfile, bouwt het image en tagt het met een versienummer.
kind: template
platform: Linux
difficulty: beginner
tech: [Docker, Dockerfile, nginx]
tags: [oefenopdracht, oefening, docker, dockerfile, image, tag, versiebeheer]
labs: [Linux-VM met Docker Engine, Internettoegang om het basisimage op te halen]
wp: [B1-K1-W2]
status: general
source: Docker documentatie | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je bouwt een eigen image met een Dockerfile en geeft het een versietag. Zo kun je later precies zeggen welke versie van de applicatie op een server draait.

## De opdracht

1. Maak een map en een eenvoudige webpagina:

```bash
mkdir ~/mijnsite && cd ~/mijnsite
echo "<h1>Versie 1.0</h1>" > index.html
```

2. Maak een bestand met de naam `Dockerfile` met deze inhoud:

```text
FROM nginx:alpine
COPY index.html /usr/share/nginx/html/index.html
```

3. Bouw het image met een versietag en start een container:

```bash
docker build -t mijnsite:1.0 .
docker run -d --name site -p 8080:80 mijnsite:1.0
curl http://localhost:8080
```

4. Pas de pagina aan naar "Versie 1.1", bouw opnieuw als `mijnsite:1.1` en voeg een tweede tag toe:

```bash
docker tag mijnsite:1.1 mijnsite:latest
docker images mijnsite
```

5. Stop de eerste container met `docker rm -f site` en start het nieuwe image op een andere poort.

## Beoordelingscriteria

- Het image `mijnsite` bestaat met minstens de tags 1.0 en 1.1.
- `curl` toont per container de juiste versietekst.
- Je legt uit dat `latest` alleen een naam is en niet automatisch het nieuwste image aanwijst.
- Je legt uit waarom een vaste versietag voor productie beter is dan `latest`.

## Controle achteraf

Voer `docker images mijnsite` uit en controleer dat 1.1 en latest dezelfde IMAGE ID hebben. Ruim daarna op met `docker rm -f` voor de containers en `docker rmi mijnsite:1.0`.

---
id: oefen-appdb-docker-compose-stack
title: Oefenopdracht: Een webapplicatie met database starten met Docker Compose
category: oefenopdrachten
subcategory: containers
description: Twee samenwerkende containers worden met één compose-bestand gestart en getest.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Docker Compose, PostgreSQL, Adminer]
tags: [oefenopdracht, oefening, docker-compose, postgresql, adminer, volume, netwerk]
labs: [Linux-VM met Docker Engine en de compose-plugin, Internettoegang voor de images]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Docker documentatie | https://docs.docker.com/compose/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je start een database en een beheerwebsite met één compose-bestand. Je ziet dat containers in dezelfde compose-omgeving elkaar bereiken op servicenaam.

## De opdracht

1. Maak een map `stack` en daarin een bestand `compose.yaml`:

```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: <wachtwoord>
    volumes:
      - dbdata:/var/lib/postgresql/data
  beheer:
    image: adminer
    ports:
      - "8080:8080"
    depends_on:
      - db
volumes:
  dbdata:
```

2. Start de stack en controleer de status:

```bash
docker compose up -d
docker compose ps
docker compose logs db
```

3. Open `http://localhost:8080`. Kies als systeem PostgreSQL, als server `db`, als gebruiker `postgres` en het wachtwoord uit het bestand.
4. Leg uit waarom je `db` als servernaam kunt gebruiken en geen IP-adres nodig hebt.
5. Stop de stack met `docker compose down` en start hem opnieuw. Controleer of de gegevens in de database er nog zijn.

> Waarschuwing: `docker compose down -v` verwijdert ook het volume `dbdata` en dus alle databasegegevens. Gebruik die optie alleen bij het opruimen na de opdracht.

## Beoordelingscriteria

- Beide services staan op `running` in `docker compose ps`.
- Inloggen via Adminer op server `db` lukt.
- Het wachtwoord staat niet in het bestand als echte waarde, maar als placeholder of in een apart `.env`-bestand.
- Na `down` en `up` zijn de gegevens behouden.

## Controle achteraf

Maak voor het stoppen een testtabel aan en controleer na het herstarten dat die er nog is. Ruim daarna op met `docker compose down -v`.

---
id: oefen-appdb-docker-logs-stats
title: Oefenopdracht: Logs en resourcegebruik van draaiende containers bekijken
category: oefenopdrachten
subcategory: containers
description: Met docker logs en docker stats wordt een haperende container onderzocht.
kind: template
platform: Linux
difficulty: beginner
tech: [Docker, docker logs, docker stats]
tags: [oefenopdracht, oefening, docker, logs, stats, troubleshooting, geheugen]
labs: [Linux-VM met Docker Engine]
wp: [B1-K3-W1]
status: general
source: Docker documentatie | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leert uitzoeken waarom een container niet doet wat je verwacht. Je kijkt eerst naar de logs en daarna naar het gebruik van processor en geheugen.

## De opdracht

1. Start twee containers, één met een geheugenlimiet:

```bash
docker run -d --name web -p 8081:80 --memory 128m nginx:alpine
docker run -d --name kapot -e POSTGRES_USER=test postgres:16
```

2. De container `kapot` draait niet. Bekijk de status en de logs:

```bash
docker ps -a
docker logs kapot
```

3. Lees de melding in de logs, zoek in de documentatie van het image welke variabele ontbreekt en start de container opnieuw met een geldige instelling (gebruik `<wachtwoord>` als placeholder in je notities).
4. Genereer verkeer naar de webcontainer en volg de logs:

```bash
curl http://localhost:8081
docker logs --tail 20 --follow web
```

5. Bekijk het resourcegebruik:

```bash
docker stats --no-stream
```

6. Noteer in een tabel per container: CPU-percentage, geheugengebruik, geheugenlimiet en het aantal processen.

## Beoordelingscriteria

- Je vindt de oorzaak van het stoppen van `kapot` in de logs en lost die op.
- Je gebruikt `--tail` of `--since` om niet de hele log te lezen.
- De tabel toont dat `web` een limiet van 128 MiB heeft en `kapot` er geen heeft.
- Je legt uit waarom de containerlogs verdwijnen als je de container verwijdert.

## Controle achteraf

Voer `docker ps` uit en controleer dat de gerepareerde container draait. Ruim alles op met `docker rm -f web kapot`.

---
id: oefen-appdb-apache-vhosts
title: Oefenopdracht: Twee websites op één Apache-server hosten met virtual hosts
category: oefenopdrachten
subcategory: webservers
description: Twee hostnamen worden op één Apache-server naar eigen webmappen geleid.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Apache, a2ensite, virtual host]
tags: [oefenopdracht, oefening, apache, virtual-host, a2ensite, webserver, hostnaam]
labs: [Debian- of Ubuntu-VM met apache2, Client of dezelfde VM voor tests met curl]
wp: [B1-K1-W2]
status: general
source: Apache HTTP Server | https://httpd.apache.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je laat één Apache-server twee websites bedienen en kiest per hostnaam de juiste webmap. Zo gebruik je één server voor meerdere sites.

## De opdracht

1. Maak twee webmappen met elk een eigen pagina:

```bash
sudo mkdir -p /var/www/site1 /var/www/site2
echo "Site 1" | sudo tee /var/www/site1/index.html
echo "Site 2" | sudo tee /var/www/site2/index.html
```

2. Maak `/etc/apache2/sites-available/site1.conf`:

```text
<VirtualHost *:80>
    ServerName site1.lab.local
    DocumentRoot /var/www/site1
</VirtualHost>
```

3. Maak op dezelfde manier `site2.conf` met `site2.lab.local` en `/var/www/site2`.
4. Activeer beide sites, schakel de standaardsite uit en controleer de configuratie:

```bash
sudo a2ensite site1 site2
sudo a2dissite 000-default
sudo apachectl configtest
sudo systemctl reload apache2
sudo apachectl -S
```

5. Test zonder DNS door de hostnaam mee te geven:

```bash
curl -H "Host: site1.lab.local" http://localhost/
curl -H "Host: site2.lab.local" http://localhost/
```

6. Voeg beide namen toe aan het hosts-bestand van je client en test in een browser.

## Beoordelingscriteria

- `apachectl -S` toont twee virtual hosts met de juiste namen en mappen.
- Elke hostnaam geeft de eigen pagina terug.
- Je legt uit welke site Apache toont als de hostnaam bij geen enkele vhost past.

## Controle achteraf

Voer `apachectl configtest` uit en verwacht `Syntax OK`. Controleer dat `/var/log/apache2/error.log` geen nieuwe fouten bevat na de herlaadactie.

---
id: oefen-net-curl-headers-redirects
title: Oefenopdracht: Statuscodes, headers en redirects van een website bekijken met curl
category: oefenopdrachten
subcategory: webservers
description: Met curl wordt de redirectketen en de responsheaders van een website geanalyseerd.
kind: template
platform: Windows en Linux
difficulty: beginner
tech: [curl, HTTP, HTTPS]
tags: [oefenopdracht, oefening, curl, http, headers, redirect, statuscode]
labs: [Windows- of Linux-client met curl, Een testwebsite die van http naar https doorverwijst]
wp: [B1-K3-W1]
status: general
source: curl documentatie | https://curl.se/docs/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leert met curl zien wat een webserver echt terugstuurt: de statuscode, de headers en de doorverwijzingen. Dat is de eerste stap bij storingen in webapplicaties.

## De opdracht

Gebruik een eigen testwebsite of een site waarvoor je toestemming hebt. In PowerShell typ je `curl.exe`, want `curl` is daar een alias van een ander commando.

1. Haal alleen de headers op van de http-variant:

```bash
curl -I http://www.voorbeeld.lab/
```

2. Noteer de statuscode en de header `Location`. Volg daarna de hele keten:

```bash
curl -sIL http://www.voorbeeld.lab/
```

3. Toon per stap de code en de uiteindelijke URL:

```bash
curl -s -o /dev/null -L -w "%{http_code} %{num_redirects} %{url_effective}\n" http://www.voorbeeld.lab/
```

4. Op Windows gebruik je `-o NUL` in plaats van `-o /dev/null`.
5. Vraag een pagina op die niet bestaat en noteer de code.
6. Vul deze tabel in:

| Code | Betekenis | Waargenomen bij |
| --- | --- | --- |
| 200 | Gelukt | |
| 301 | Blijvend verplaatst | |
| 302 | Tijdelijk verplaatst | |
| 404 | Niet gevonden | |

7. Noteer ook de headers `Server` en `Content-Type`, en of `Strict-Transport-Security` aanwezig is.

## Beoordelingscriteria

- De redirectketen is volledig en in de juiste volgorde genoteerd.
- Het verschil tussen 301 en 302 is correct uitgelegd.
- Je noemt wat een ontbrekende `Strict-Transport-Security`-header betekent voor de beveiliging.

## Controle achteraf

Herhaal stap 3 en controleer dat de eindcode 200 is en het aantal redirects overeenkomt met je notities.

---
id: oefen-appdb-iis-certificaat-interne-ca
title: Oefenopdracht: Een webservercertificaat aanvragen bij een interne CA en koppelen aan IIS
category: oefenopdrachten
subcategory: webservers
description: Een certificaat wordt aangevraagd bij de interne CA en als HTTPS-binding in IIS gezet.
kind: template
platform: Windows Server
difficulty: gevorderd
tech: [IIS, AD CS, HTTPS]
tags: [oefenopdracht, oefening, iis, certificaat, interne-ca, https, binding]
labs: [Windows Server met IIS in een domein, Interne enterprise-CA met een webservertemplate, Domeinaccount met beheerrechten op de webserver]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je zet een website op IIS achter HTTPS met een certificaat van de interne CA. Clients in het domein vertrouwen dat certificaat zonder waarschuwing.

## De opdracht

1. Controleer in de IIS-beheerconsole dat de site bestaat en op poort 80 antwoordt.
2. Open **Server Certificates** voor de server en kies **Create Domain Certificate**.
3. Vul als algemene naam de volledige hostnaam in die gebruikers gebruiken, bijvoorbeeld `web01.contoso.local`. Kies de interne CA en geef het certificaat een herkenbare vriendelijke naam.
4. Open de bindingen van de site (**Bindings**) en voeg een binding toe: type `https`, poort 443, en kies het nieuwe certificaat.
5. Controleer het certificaat en de binding in PowerShell:

```powershell
Get-ChildItem Cert:\LocalMachine\My | Select-Object Subject, NotAfter, Thumbprint
Get-WebBinding -Name "Default Web Site" -Protocol https
```

6. Test vanaf een domeinclient:

```powershell
Test-NetConnection web01.contoso.local -Port 443
curl.exe -I https://web01.contoso.local/
```

7. Test ook met het IP-adres in plaats van de naam en leg uit waarom je dan een naamfout krijgt.

## Beoordelingscriteria

- Het certificaat staat in de computeropslag Personal en is nog niet verlopen.
- De HTTPS-binding gebruikt dat certificaat.
- De test op de hostnaam geeft geen certificaatwaarschuwing.
- Je legt uit dat de naam in het certificaat moet overeenkomen met de naam waarmee gebruikers verbinden.

## Controle achteraf

Noteer de einddatum van het certificaat en plan een herinnering ruim daarvoor. Controleer dat de HTTP-binding nog werkt of bewust is vervangen door een doorverwijzing naar HTTPS.

---
id: oefen-appdb-pg-explain-index
title: Oefenopdracht: Een trage query verklaren met EXPLAIN ANALYZE en een index toevoegen in PostgreSQL
category: oefenopdrachten
subcategory: databases
description: Het queryplan wordt voor en na het toevoegen van een index vergeleken.
kind: template
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, EXPLAIN, index]
tags: [oefenopdracht, oefening, postgresql, explain, index, queryplan, prestaties]
labs: [Linux-VM met PostgreSQL, psql-client, Een lege testdatabase]
wp: [B1-K1-W3, B1-K3-W2]
status: general
source: PostgreSQL | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leest een queryplan en laat zien dat een index een zoekopdracht sneller maakt. Je ziet het verschil tussen een volledige tabelscan en een indexscan.

## De opdracht

1. Maak in een testdatabase een tabel met 500.000 rijen:

```sql
CREATE TABLE orders AS
SELECT g AS id,
       (random() * 10000)::int AS klant_id,
       now() - random() * interval '365 days' AS besteld_op
FROM generate_series(1, 500000) AS g;
ANALYZE orders;
```

2. Voer de query uit met plan en echte tijden:

```sql
EXPLAIN ANALYZE SELECT * FROM orders WHERE klant_id = 4242;
```

3. Noteer het plantype (verwacht `Seq Scan`), het aantal verwerkte rijen en de `Execution Time`.
4. Maak een index en werk de statistieken bij:

```sql
CREATE INDEX idx_orders_klant ON orders (klant_id);
ANALYZE orders;
```

5. Voer de query opnieuw uit en vergelijk plantype en tijd. Verwacht een `Index Scan` of `Bitmap Heap Scan`.

> Waarschuwing: `EXPLAIN ANALYZE` voert de query echt uit. Bij INSERT, UPDATE of DELETE verandert dus data. Zet zo'n test tussen `BEGIN` en `ROLLBACK`.

## Beoordelingscriteria

- Het plan voor en na de index is genoteerd en vergeleken.
- De uitvoeringstijd is aantoonbaar korter na de index.
- Je legt uit dat een index schrijfacties iets trager maakt en ruimte kost.

## Controle achteraf

Controleer met `\d orders` in psql dat de index bestaat. Ruim op met `DROP INDEX idx_orders_klant;` en `DROP TABLE orders;` in de testdatabase.

---
id: oefen-appdb-pg-csv-import
title: Oefenopdracht: Een CSV-bestand importeren in een PostgreSQL-tabel met copy
category: oefenopdrachten
subcategory: databases
description: Een CSV-export wordt in een tabel geladen en op aantallen en datatypes gecontroleerd.
kind: template
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, psql, CSV]
tags: [oefenopdracht, oefening, postgresql, csv, copy, import, datatypes]
labs: [Linux-VM met PostgreSQL, psql-client, Een CSV-bestand klanten.csv met kopregel en ongeveer 100 rijen]
wp: [B1-K1-W3]
status: general
source: PostgreSQL | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je laadt gegevens uit een CSV-export in een databasetabel en controleert dat alles goed is aangekomen. Dit komt vaak voor bij migraties en rapportages.

## De opdracht

1. Bekijk het bestand en tel de regels:

```bash
head -3 klanten.csv
wc -l klanten.csv
```

2. Maak een tabel die bij de kolommen past, bijvoorbeeld:

```sql
CREATE TABLE klanten (
  id integer PRIMARY KEY,
  naam text NOT NULL,
  plaats text,
  aangemeld date
);
```

3. Importeer het bestand vanuit psql. Het commando `\copy` leest het bestand op de client, dus je hebt geen bestandsrechten op de server nodig:

```text
\copy klanten FROM 'klanten.csv' WITH (FORMAT csv, HEADER true)
```

4. Controleer het resultaat:

```sql
SELECT count(*) FROM klanten;
SELECT * FROM klanten ORDER BY id LIMIT 5;
```

5. Vergelijk het aantal rijen met `wc -l` (min één voor de kopregel).
6. Pas één regel in een kopie van het bestand aan met een letter in de kolom `id` en importeer opnieuw in een lege tabel. Noteer de foutmelding en de regel waarop die wijst.

> Waarschuwing: `TRUNCATE klanten;` wist alle rijen. Gebruik dit alleen op de testtabel voordat je opnieuw importeert.

## Beoordelingscriteria

- Het aantal rijen in de tabel komt overeen met het bestand.
- De datatypes zijn passend gekozen en je kunt uitleggen waarom.
- Je legt uit waarom een fout halverwege de import alle rijen van dat commando terugdraait.

## Controle achteraf

Controleer met `\d klanten` de kolomtypen en met `SELECT count(*) FROM klanten WHERE naam IS NULL;` dat er geen lege namen zijn binnengekomen.

---
id: oefen-appdb-sqlite-shell
title: Oefenopdracht: Een SQLite-databasebestand openen en bevragen met de sqlite3-shell
category: oefenopdrachten
subcategory: databases
description: De student bekijkt tabellen en schema van een applicatiedatabase in een SQLite-bestand.
kind: template
platform: Linux en Windows
difficulty: beginner
tech: [SQLite, sqlite3]
tags: [oefenopdracht, oefening, sqlite, sqlite3, schema, applicatiedatabase, kopie]
labs: [Linux- of Windows-systeem met sqlite3, Een kopie van een SQLite-bestand van een applicatie of een zelfgemaakt testbestand]
wp: [B1-K1-W3]
status: general
source: SQLite | https://www.sqlite.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Veel applicaties bewaren hun gegevens in een SQLite-bestand. Je leert zo'n bestand veilig openen en uitzoeken welke tabellen en kolommen erin zitten.

## De opdracht

1. Werk altijd op een kopie, nooit op het bestand van een draaiende applicatie. Maak zo nodig eerst een testbestand:

```bash
sqlite3 test.db "CREATE TABLE gebruikers (id INTEGER PRIMARY KEY, naam TEXT, actief INTEGER); INSERT INTO gebruikers (naam, actief) VALUES ('Anna', 1), ('Bram', 0);"
```

2. Open het bestand alleen-lezen:

```bash
sqlite3 -readonly test.db
```

3. Voer in de shell deze commando's uit en noteer wat je ziet:

```text
.tables
.schema gebruikers
.headers on
.mode column
SELECT * FROM gebruikers;
PRAGMA table_info(gebruikers);
PRAGMA integrity_check;
.quit
```

4. Probeer in de alleen-lezen shell een `INSERT` uit te voeren en noteer de melding.
5. Haal alle tabelnamen op met een gewone query op de systeemtabel:

```sql
SELECT name FROM sqlite_master WHERE type = 'table';
```

6. Beschrijf in twee zinnen waarom je een SQLite-bestand van een draaiende applicatie niet zomaar kopieert of aanpast.

## Beoordelingscriteria

- Je vindt tabellen, kolommen en datatypes zonder iets te wijzigen.
- `PRAGMA integrity_check;` geeft `ok`.
- Je legt uit dat een poging tot schrijven in alleen-lezen modus wordt geweigerd.

## Controle achteraf

Controleer dat de bestandsgrootte en wijzigingsdatum van `test.db` niet veranderd zijn door je alleen-lezen sessie.

---
id: oefen-appdb-pg-instelling-wijzigen
title: Oefenopdracht: Een PostgreSQL-instelling wijzigen en het effect controleren via pg_settings
category: oefenopdrachten
subcategory: databases
description: Een parameter wordt aangepast, herladen en in pg_settings geverifieerd.
kind: template
platform: PostgreSQL
difficulty: gemiddeld
tech: [PostgreSQL, pg_settings, ALTER SYSTEM]
tags: [oefenopdracht, oefening, postgresql, pg_settings, alter-system, configuratie, herladen]
labs: [Linux-VM met PostgreSQL, Superuser-account op de testserver]
wp: [B1-K1-W3, B1-K3-W1]
status: general
source: PostgreSQL | https://www.postgresql.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je wijzigt een serverinstelling, laadt de configuratie opnieuw en bewijst via `pg_settings` dat de nieuwe waarde actief is. Je ziet ook dat sommige instellingen een herstart vragen.

## De opdracht

Voer dit uit op een testserver, niet op productie.

1. Bekijk de huidige waarde en het type instelling:

```sql
SELECT name, setting, unit, context, source
FROM pg_settings
WHERE name = 'log_min_duration_statement';
```

2. Noteer de kolom `context`. Bij `sighup` is een herlaadactie genoeg, bij `postmaster` is een herstart nodig.
3. Zet de waarde op 500 milliseconden en laad de configuratie opnieuw:

```sql
ALTER SYSTEM SET log_min_duration_statement = '500ms';
SELECT pg_reload_conf();
```

4. Controleer de nieuwe waarde:

```sql
SHOW log_min_duration_statement;
SELECT name, setting, unit, source, sourcefile FROM pg_settings
WHERE name = 'log_min_duration_statement';
```

5. Voer `SELECT pg_sleep(1);` uit en zoek de regel in het PostgreSQL-logbestand.
6. Zoek een instelling met `context = 'postmaster'`, bijvoorbeeld `max_connections`. Pas die aan met `ALTER SYSTEM` en kijk in `pg_settings` naar de kolom `pending_restart`.
7. Maak je wijzigingen ongedaan:

```sql
ALTER SYSTEM RESET log_min_duration_statement;
ALTER SYSTEM RESET max_connections;
SELECT pg_reload_conf();
```

## Beoordelingscriteria

- Je verklaart het verschil tussen `sighup` en `postmaster` met een voorbeeld.
- De nieuwe waarde is zichtbaar in `pg_settings` en in het logbestand.
- Je legt uit dat `ALTER SYSTEM` naar `postgresql.auto.conf` schrijft en niet naar `postgresql.conf`.

## Controle achteraf

Voer de query uit stap 1 opnieuw uit en controleer dat de waarde weer de oorspronkelijke is en `pending_restart` op `f` staat.
