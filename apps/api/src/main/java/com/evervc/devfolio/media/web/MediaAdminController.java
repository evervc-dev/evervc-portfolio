package com.evervc.devfolio.media.web;

import com.evervc.devfolio.media.MediaStorage;
import com.evervc.devfolio.media.MediaStorage.StoredObject;
import com.evervc.devfolio.media.application.MediaLibrary;
import com.evervc.devfolio.media.application.MediaLibrary.DeleteResult;
import com.evervc.devfolio.media.application.MediaLibrary.FileView;
import com.evervc.devfolio.shared.web.BadRequestException;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.Set;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/**
 * Subida desde el editor (drag & drop). Solo imágenes y PDF (CV); 8 MB máx. Se valida la firma real del archivo.
 * También la biblioteca de archivos: listar y borrar los que no se usan.
 */
@RestController
@RequestMapping("/api/v1/admin/media")
class MediaAdminController {

    private static final long MAX_BYTES = 8L * 1024 * 1024;
    private static final Set<String> ALLOWED = Set.of("image/png", "image/jpeg", "image/webp", "image/gif", "image/avif", "application/pdf");
    private final MediaStorage storage;
    private final MediaLibrary library;

    MediaAdminController(MediaStorage storage, MediaLibrary library) {
        this.storage = storage;
        this.library = library;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    StoredObject upload(@RequestParam("file") MultipartFile file, @RequestParam(defaultValue = "posts") String folder) throws IOException {
        if (file.isEmpty() || file.getSize() > MAX_BYTES) throw new BadRequestException("Archivo vacío o mayor a 8 MB");
        String type = sniff(file);
        if (!ALLOWED.contains(type)) throw new BadRequestException("Tipo de archivo no permitido");
        try (InputStream in = file.getInputStream()) {
            return storage.put(folder, file.getOriginalFilename(), type, file.getSize(), in);
        }
    }

    /** Biblioteca: todos los archivos con dónde se usa cada uno. */
    @GetMapping
    List<FileView> list() {
        return library.list();
    }

    /** Borra solo los que no se usan y tienen más de 24 h; el resto vuelve en {@code skipped} con el motivo. */
    @PostMapping("/delete")
    DeleteResult delete(@RequestBody DeleteRequest req) {
        if (req == null || req.keys() == null || req.keys().isEmpty()) throw new BadRequestException("Indica qué archivos borrar");
        return library.delete(req.keys());
    }

    record DeleteRequest(List<String> keys) {}

    /** No confiamos en el Content-Type del cliente: miramos los magic bytes. */
    static String sniff(MultipartFile file) throws IOException {
        byte[] h = new byte[12];
        try (InputStream in = file.getInputStream()) {
            int n = in.readNBytes(h, 0, h.length);
            if (n < 4) return "unknown";
        }
        if ((h[0] & 0xFF) == 0x89 && h[1] == 'P' && h[2] == 'N' && h[3] == 'G') return "image/png";
        if ((h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8) return "image/jpeg";
        if (h[0] == 'G' && h[1] == 'I' && h[2] == 'F') return "image/gif";
        if (h[0] == '%' && h[1] == 'P' && h[2] == 'D' && h[3] == 'F') return "application/pdf";
        if (h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F' && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P') return "image/webp";
        if (h[4] == 'f' && h[5] == 't' && h[6] == 'y' && h[7] == 'p' && h[8] == 'a' && h[9] == 'v' && h[10] == 'i') return "image/avif";
        return "unknown";
    }
}
