package br.edu.amf.artid.artwork;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ArtworkRepository extends JpaRepository<Artwork, Long> {
    List<Artwork> findAllByOrderByTargetIndex();
}
