package com.evervc.devfolio.media.web;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

class FileSniffingTest {

    @Test
    void detectsRealTypeIgnoringClaimedContentType() throws Exception {
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};
        byte[] pdf = {'%', 'P', 'D', 'F', '-', '1', '.', '7', 0, 0, 0, 0};
        byte[] html = "<script>alert(1)</script>".getBytes();
        assertThat(MediaAdminController.sniff(new MockMultipartFile("f", "a.png", "image/png", png))).isEqualTo("image/png");
        assertThat(MediaAdminController.sniff(new MockMultipartFile("f", "cv.pdf", "application/pdf", pdf))).isEqualTo("application/pdf");
        assertThat(MediaAdminController.sniff(new MockMultipartFile("f", "x.png", "image/png", html))).isEqualTo("unknown");
    }
}
