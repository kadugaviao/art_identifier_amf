package br.edu.amf.artid.artwork;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

@Entity
public class Artwork {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Posição da imagem no targets.mind (o que o MindAR informa ao reconhecer). */
    private short targetIndex;
    private String slug;
    private String title;
    private String artist;
    /** Ex.: "Óleo sobre tela"; null = não mostra. */
    private String technique;
    @Column(columnDefinition = "text")
    private String story;
    /** Nome do MP3 em app.audio-dir; null = ainda não gerado. */
    private String audioFile;

    protected Artwork() {}

    /** Para testes. */
    public Artwork(String slug, String story) {
        this.slug = slug;
        this.story = story;
    }

    public Long getId() { return id; }
    public short getTargetIndex() { return targetIndex; }
    public String getSlug() { return slug; }
    public String getTitle() { return title; }
    public String getArtist() { return artist; }
    public String getTechnique() { return technique; }
    public String getStory() { return story; }
    public String getAudioFile() { return audioFile; }
    public void setAudioFile(String audioFile) { this.audioFile = audioFile; }
}
