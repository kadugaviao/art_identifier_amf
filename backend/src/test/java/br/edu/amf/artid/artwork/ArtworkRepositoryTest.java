package br.edu.amf.artid.artwork;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.groups.Tuple.tuple;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Migrations do Flyway no mesmo Postgres do docker-compose, com ddl-auto=validate: se a entidade e a tabela
 * divergirem, este teste falha (em vez de o app só falhar ao subir).
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers
class ArtworkRepositoryTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");

    @Autowired ArtworkRepository repository;

    @Test
    void obrasDoSeedNaOrdemDoTargetsMind() {
        assertThat(repository.findAllByOrderByTargetIndex())
                .extracting(Artwork::getTargetIndex, Artwork::getSlug, Artwork::getTechnique)
                .containsExactly(
                        tuple((short) 0, "fiori", "Acrílica e esmalte sobre tela"),
                        tuple((short) 1, "tetti-di-gubbio", "Óleo sobre tela"));
    }
}
