package materials

import (
	"context"
	"errors"
	"io"
	"path/filepath"
	"strings"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"miestudio/backend/internal/common"
	"miestudio/backend/internal/storage"
)

type Service interface {
	ListMateriales(ctx context.Context, usuarioID, materiaID, categoria string) ([]Material, error)
	GetMaterial(ctx context.Context, id string, usuarioID ...string) (*Material, error)
	GetFilePath(ctx context.Context, id string, usuarioID ...string) (string, *Material, error)
	GetFileStream(ctx context.Context, id string, usuarioID ...string) (io.ReadCloser, int64, *Material, error)
	GetPresignedURL(ctx context.Context, id string, usuarioID ...string) (string, *Material, error)
	UploadMaterial(ctx context.Context, usuarioID, materiaID, titulo, categoria, unidad string, file io.Reader, filename string, mimeType string) (*Material, error)
	UpdateMaterial(ctx context.Context, id string, dto UpdateMaterialDTO, usuarioID ...string) (*Material, error)
	DeleteMaterial(ctx context.Context, id string, usuarioID ...string) error
	DeleteMaterialesByMateria(ctx context.Context, usuarioID, materiaID string) (int, error)
	SincronizarPaginasMateriales(ctx context.Context) error
}

type service struct {
	repo              Repository
	storage           storage.StorageService
	presignedRedirect bool
}

func NewService(repo Repository, storage storage.StorageService, presignedRedirect ...bool) Service {
	redirect := len(presignedRedirect) > 0 && presignedRedirect[0]
	return &service{repo: repo, storage: storage, presignedRedirect: redirect}
}

func (s *service) ListMateriales(ctx context.Context, usuarioID, materiaID, categoria string) ([]Material, error) {
	return s.repo.GetByMateria(ctx, usuarioID, materiaID, categoria)
}

func (s *service) GetMaterial(ctx context.Context, id string, usuarioID ...string) (*Material, error) {
	mat, err := s.repo.GetByID(ctx, id)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, errors.New("material no encontrado")
		}
		return nil, err
	}
	if err := common.CheckOwnership(mat.UsuarioID, common.FirstArg(usuarioID...)); err != nil {
		return nil, err
	}

	if mat.CantPaginas == nil && isPDF(mat.ArchivoNombreOriginal, mat.MimeType) {
		if rc, _, err := s.storage.Get(ctx, mat.ArchivoKey); err == nil {
			if count, err := CountPDFPagesFromReader(rc); err == nil && count > 0 {
				mat.CantPaginas = &count
				_ = s.repo.Update(ctx, mat)
			}
			_ = rc.Close()
		}
	}

	return mat, nil
}

func (s *service) GetFilePath(ctx context.Context, id string, usuarioID ...string) (string, *Material, error) {
	mat, err := s.GetMaterial(ctx, id, usuarioID...)
	if err != nil {
		return "", nil, err
	}
	filePath := s.storage.GetFilePath(mat.ArchivoKey)
	return filePath, mat, nil
}

func (s *service) GetFileStream(ctx context.Context, id string, usuarioID ...string) (io.ReadCloser, int64, *Material, error) {
	mat, err := s.GetMaterial(ctx, id, usuarioID...)
	if err != nil {
		return nil, 0, nil, err
	}
	rc, size, err := s.storage.GetStream(ctx, mat.ArchivoKey)
	if err != nil {
		return nil, 0, nil, err
	}
	return rc, size, mat, nil
}

func (s *service) GetPresignedURL(ctx context.Context, id string, usuarioID ...string) (string, *Material, error) {
	if !s.presignedRedirect {
		return "", nil, nil
	}
	mat, err := s.GetMaterial(ctx, id, usuarioID...)
	if err != nil {
		return "", nil, err
	}
	url, err := s.storage.GetURL(ctx, mat.ArchivoKey)
	if err != nil {
		return "", nil, err
	}
	return url, mat, nil
}

func (s *service) UploadMaterial(ctx context.Context, usuarioID, materiaID, titulo, categoria, unidad string, file io.Reader, filename string, mimeType string) (*Material, error) {
	if materiaID == "" {
		return nil, errors.New("materia_id es requerido")
	}
	if titulo == "" {
		titulo = filename
	}
	if categoria == "" {
		categoria = "TEORIA"
	}
	if mimeType == "" {
		mimeType = "application/pdf"
	}

	key, size, err := s.storage.Save(ctx, file, filename, mimeType)
	if err != nil {
		return nil, err
	}

	var cantPaginas *int
	if isPDF(filename, mimeType) {
		if rc, _, err := s.storage.Get(ctx, key); err == nil {
			if count, err := CountPDFPagesFromReader(rc); err == nil && count > 0 {
				cantPaginas = &count
			}
			_ = rc.Close()
		}
	}

	material := &Material{
		ID:                    uuid.New().String(),
		UsuarioID:             usuarioID,
		MateriaID:             materiaID,
		Titulo:                titulo,
		Categoria:             categoria,
		Unidad:                unidad,
		ArchivoNombreOriginal: filename,
		ArchivoKey:            key,
		MimeType:              mimeType,
		TamanioBytes:          size,
		CantPaginas:           cantPaginas,
		PaginaActual:          1,
		Leido:                 false,
	}

	if err := s.repo.Create(ctx, material); err != nil {
		_ = s.storage.Delete(ctx, key)
		return nil, err
	}

	return material, nil
}

func (s *service) UpdateMaterial(ctx context.Context, id string, dto UpdateMaterialDTO, usuarioID ...string) (*Material, error) {
	mat, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := common.CheckOwnership(mat.UsuarioID, common.FirstArg(usuarioID...)); err != nil {
		return nil, err
	}

	if dto.Titulo != nil {
		mat.Titulo = *dto.Titulo
	}
	if dto.Categoria != nil {
		mat.Categoria = *dto.Categoria
	}
	if dto.Unidad != nil {
		mat.Unidad = *dto.Unidad
	}
	if dto.PaginaActual != nil {
		mat.PaginaActual = *dto.PaginaActual
	}
	if dto.Leido != nil {
		mat.Leido = *dto.Leido
	}

	if err := s.repo.Update(ctx, mat); err != nil {
		return nil, err
	}

	return mat, nil
}

func (s *service) DeleteMaterial(ctx context.Context, id string, usuarioID ...string) error {
	mat, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if err := common.CheckOwnership(mat.UsuarioID, common.FirstArg(usuarioID...)); err != nil {
		return err
	}

	_ = s.storage.Delete(ctx, mat.ArchivoKey)
	return s.repo.Delete(ctx, id)
}

func (s *service) DeleteMaterialesByMateria(ctx context.Context, usuarioID, materiaID string) (int, error) {
	materials, err := s.repo.DeleteByMateria(ctx, usuarioID, materiaID)
	if err != nil {
		return 0, err
	}

	for _, mat := range materials {
		_ = s.storage.Delete(ctx, mat.ArchivoKey)
	}

	return len(materials), nil
}

func (s *service) SincronizarPaginasMateriales(ctx context.Context) error {
	pending, err := s.repo.GetPendingPageCount(ctx)
	if err != nil {
		return err
	}

	for i := range pending {
		mat := &pending[i]
		if !isPDF(mat.ArchivoNombreOriginal, mat.MimeType) {
			continue
		}
		if rc, _, err := s.storage.Get(ctx, mat.ArchivoKey); err == nil {
			if count, err := CountPDFPagesFromReader(rc); err == nil && count > 0 {
				mat.CantPaginas = &count
				_ = s.repo.Update(ctx, mat)
			}
			_ = rc.Close()
		}
	}
	return nil
}

func isPDF(filename, mimeType string) bool {
	return strings.EqualFold(filepath.Ext(filename), ".pdf") || mimeType == "application/pdf"
}
