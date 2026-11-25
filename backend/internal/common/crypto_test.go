package common

import (
	"strings"
	"testing"
)

func TestEncryptAndDecryptSecret(t *testing.T) {
	key := "miestudio-test-encryption-key-32bytes"
	secret := "AIzaSyD-ExampleGeminiSecretKey12345"

	encrypted, err := EncryptSecret(secret, key)
	if err != nil {
		t.Fatalf("EncryptSecret failed: %v", err)
	}
	if !strings.HasPrefix(encrypted, "enc:v1:") {
		t.Errorf("expected prefix enc:v1:, got %s", encrypted)
	}
	if encrypted == secret {
		t.Errorf("encrypted value must differ from plaintext")
	}

	decrypted, err := DecryptSecret(encrypted, key)
	if err != nil {
		t.Fatalf("DecryptSecret failed: %v", err)
	}
	if decrypted != secret {
		t.Errorf("expected %q, got %q", secret, decrypted)
	}

	// Backward compatibility with legacy plaintext values
	legacyPlain := "legacy-unencrypted-key"
	res, err := DecryptSecret(legacyPlain, key)
	if err != nil {
		t.Fatalf("DecryptSecret failed on legacy plaintext: %v", err)
	}
	if res != legacyPlain {
		t.Errorf("expected %q, got %q", legacyPlain, res)
	}

	// Empty input
	emptyEnc, err := EncryptSecret("   ", key)
	if err != nil || emptyEnc != "" {
		t.Errorf("expected empty output for blank input, got %q, err=%v", emptyEnc, err)
	}
}
