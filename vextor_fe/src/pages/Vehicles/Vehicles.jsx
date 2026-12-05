
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Truck,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Grid2X2,
  List,
  X,
  AlertTriangle
} from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Badge } from '../../components/ui/Badge';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { vehicleService } from './services/vehicleService';
import { useTranslation } from 'react-i18next';
import { API_BASE_URL } from '../../config/api';

// Helper para combinar clases CSS
const cn = (...classes) => classes.filter(Boolean).join(' ');

const VEHICLE_STATUSES = [
  { value: 'DISPONIBLE', label: 'Disponible', variant: 'success' },
  { value: 'EN_RUTA', label: 'En Ruta', variant: 'info', pulse: true },
  { value: 'MANTENIMIENTO', label: 'Mantenimiento', variant: 'warning' },
  { value: 'INACTIVO', label: 'Inactivo', variant: 'danger' }
];

const VEHICLE_TYPES = [
  'Automóvil',
  'Camioneta',
  'Furgón',
  'Camión',
  'Bus'
];

const Vehicles = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [vehicles, setVehicles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);

  const [selectedImages, setSelectedImages] = useState([]);
  const [selectedImagePreviews, setSelectedImagePreviews] = useState([]);
  const [deletingImageIds, setDeletingImageIds] = useState([]);

  const [viewMode, setViewMode] = useState('list');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [currentVehicle, setCurrentVehicle] = useState(null);
  const [vehicleToDelete, setVehicleToDelete] = useState(null);

  const [formData, setFormData] = useState({
    placa: '',
    marca: '',
    modelo: '',
    anio: '',
    color: '',
    tipo_vehiculo: 'Automóvil',
    capacidad_pasajeros: '5',
    kilometraje_actual: '0',
    kilometraje_limite_mantenimiento: '',
    estado_vehiculo: 'DISPONIBLE',
    documentacion_vehiculo: ''
  });

  const [formErrors, setFormErrors] = useState({});
  const [apiError, setApiError] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Cargar vehículos
  const loadVehicles = async () => {
    setIsLoading(true);

    try {
      const data = await vehicleService.getVehicles();
      setVehicles(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error cargando vehículos:', err);
      setApiError(err.message || 'No se pudieron cargar los vehículos.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  // Crear vistas previas de las fotografías seleccionadas
  useEffect(() => {
    const previews = selectedImages.map((image) => ({
      name: image.name,
      url: URL.createObjectURL(image)
    }));

    setSelectedImagePreviews(previews);

    return () => {
      previews.forEach((preview) => URL.revokeObjectURL(preview.url));
    };
  }, [selectedImages]);

  // Abrir formulario cuando se recibe action=new
  useEffect(() => {
    if (searchParams.get('action') === 'new' && !isLoading) {
      handleOpenCreate();
      setSearchParams({});
    }
  }, [searchParams, isLoading, setSearchParams]);

  // Manejar cambios en los campos
  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));

    if (formErrors[name]) {
      setFormErrors((prev) => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  // Validar formulario
  const validateForm = () => {
    const errors = {};
    const currentYear = new Date().getFullYear();

    if (!formData.placa.trim()) {
      errors.placa = 'La placa es obligatoria';
    } else if (!/^[A-Z]{3}-?([0-9]{3}|[0-9]{2}[A-Z])$/i.test(formData.placa.trim())) {
      errors.placa = 'Formato inválido. Ej: ABC-123';
    }

    if (!formData.marca.trim()) {
      errors.marca = 'La marca es obligatoria';
    }

    if (!formData.modelo.trim()) {
      errors.modelo = 'El modelo es obligatorio';
    }

    const anioNum = Number(formData.anio);

    if (!formData.anio) {
      errors.anio = 'El año es obligatorio';
    } else if (
      !Number.isInteger(anioNum) ||
      anioNum < 1950 ||
      anioNum > currentYear + 1
    ) {
      errors.anio = `Año inválido (1950 - ${currentYear + 1})`;
    }

    const pasajerosNum = Number(formData.capacidad_pasajeros);

    if (!formData.capacidad_pasajeros) {
      errors.capacidad_pasajeros = 'Obligatorio';
    } else if (!Number.isInteger(pasajerosNum) || pasajerosNum <= 0) {
      errors.capacidad_pasajeros = 'Debe ser mayor a 0';
    }

    const kmActualNum = Number(formData.kilometraje_actual);

    if (
      formData.kilometraje_actual === '' ||
      !Number.isFinite(kmActualNum) ||
      kmActualNum < 0
    ) {
      errors.kilometraje_actual = 'Kilometraje inválido';
    }

    const kmLimiteNum = Number(formData.kilometraje_limite_mantenimiento);

    if (
      !formData.kilometraje_limite_mantenimiento ||
      !Number.isFinite(kmLimiteNum) ||
      kmLimiteNum <= kmActualNum
    ) {
      errors.kilometraje_limite_mantenimiento =
        'Debe ser mayor al kilometraje actual';
    }

    return errors;
  };

  // Abrir formulario para registrar
  const handleOpenCreate = () => {
    setCurrentVehicle(null);
    setSelectedImages([]);
    setFormData({
      placa: '',
      marca: '',
      modelo: '',
      anio: '',
      color: '',
      tipo_vehiculo: 'Automóvil',
      capacidad_pasajeros: '5',
      kilometraje_actual: '0',
      kilometraje_limite_mantenimiento: '',
      estado_vehiculo: 'DISPONIBLE',
      documentacion_vehiculo: ''
    });

    setFormErrors({});
    setApiError('');
    setIsFormOpen(true);
  };

  // Abrir formulario para editar
  const handleOpenEdit = (vehicle) => {
    setCurrentVehicle(vehicle);
    setSelectedImages([]);

    setFormData({
      placa: vehicle.placa || '',
      marca: vehicle.marca || '',
      modelo: vehicle.modelo || '',
      anio: String(vehicle.anio ?? ''),
      color: vehicle.color || '',
      tipo_vehiculo: vehicle.tipo_vehiculo || 'Automóvil',
      capacidad_pasajeros: String(vehicle.capacidad_pasajeros ?? ''),
      kilometraje_actual: String(vehicle.kilometraje_actual ?? '0'),
      kilometraje_limite_mantenimiento: String(
        vehicle.kilometraje_limite_mantenimiento ?? ''
      ),
      estado_vehiculo: vehicle.estado_vehiculo || 'DISPONIBLE',
      documentacion_vehiculo: vehicle.documentacion_vehiculo || ''
    });

    setFormErrors({});
    setApiError('');
    setIsFormOpen(true);
  };

  // Eliminar fotografía existente
  const handleDeleteVehicleImage = async (image) => {
    if (
      !currentVehicle?.id_vehiculo ||
      deletingImageIds.includes(image.id_imagen)
    ) {
      return;
    }

    setDeletingImageIds((prev) => [...prev, image.id_imagen]);
    setApiError('');

    try {
      await vehicleService.deleteVehicleImage(
        currentVehicle.id_vehiculo,
        image.id_imagen
      );

      const remainingImages = (currentVehicle.imagenes || []).filter(
        (item) => item.id_imagen !== image.id_imagen
      );

      const normalizedImages = image.es_principal
        ? remainingImages.map((item, index) => ({
            ...item,
            es_principal: index === 0
          }))
        : remainingImages;

      setCurrentVehicle((prev) => ({
        ...prev,
        imagenes: normalizedImages
      }));

      setVehicles((prev) =>
        prev.map((vehicle) =>
          vehicle.id_vehiculo === currentVehicle.id_vehiculo
            ? { ...vehicle, imagenes: normalizedImages }
            : vehicle
        )
      );
    } catch (err) {
      setApiError(err.message || 'No se pudo eliminar la fotografía.');
    } finally {
      setDeletingImageIds((prev) =>
        prev.filter((id) => id !== image.id_imagen)
      );
    }
  };

  // Seleccionar fotografías
  const handleImageSelection = (event) => {
    const incoming = Array.from(event.target.files || []);
    const validImages = [];
    const maxSize = 10 * 1024 * 1024;

    for (const image of incoming) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type)) {
        setApiError('Solo se permiten imágenes JPG, PNG o WEBP.');
        continue;
      }

      if (image.size > maxSize) {
        setApiError(`La imagen ${image.name} supera el límite de 10 MB.`);
        continue;
      }

      validImages.push(image);
    }

    if (validImages.length > 0) {
      setApiError('');
      setSelectedImages((prev) => [...prev, ...validImages]);
    }

    event.target.value = '';
  };

  // Guardar vehículo
  const handleFormSubmit = async (e) => {
    e.preventDefault();

    const errors = validateForm();

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsSubmitLoading(true);
    setApiError('');

    try {
      const payload = {
        ...formData,
        placa: formData.placa.trim().toUpperCase(),
        marca: formData.marca.trim(),
        modelo: formData.modelo.trim(),
        anio: Number(formData.anio),
        capacidad_pasajeros: Number(formData.capacidad_pasajeros),
        kilometraje_actual: Number(formData.kilometraje_actual),
        kilometraje_limite_mantenimiento: Number(
          formData.kilometraje_limite_mantenimiento
        )
      };

      let savedVehicle;

      if (currentVehicle) {
        savedVehicle = await vehicleService.updateVehicle(
          currentVehicle.id_vehiculo,
          payload
        );
      } else {
        savedVehicle = await vehicleService.createVehicle(payload);
      }

      if (selectedImages.length > 0 && savedVehicle?.id_vehiculo) {
        await vehicleService.uploadVehicleImages(
          savedVehicle.id_vehiculo,
          selectedImages
        );
      }

      setIsFormOpen(false);
      setSelectedImages([]);
      await loadVehicles();
    } catch (err) {
      console.error('Error guardando vehículo:', err);
      setApiError(
        err.message || 'Ocurrió un error al procesar el vehículo.'
      );
    } finally {
      setIsSubmitLoading(false);
    }
  };

  // Abrir confirmación de eliminación
  const handleOpenDelete = (vehicle) => {
    setVehicleToDelete(vehicle);
    setApiError('');
    setIsDeleteOpen(true);
  };

  // Eliminar vehículo
  const handleConfirmDelete = async () => {
    if (!vehicleToDelete?.id_vehiculo) return;

    setIsSubmitLoading(true);
    setApiError('');

    try {
      await vehicleService.deleteVehicle(vehicleToDelete.id_vehiculo);

      setIsDeleteOpen(false);
      setVehicleToDelete(null);

      await loadVehicles();
    } catch (err) {
      console.error('Error eliminando vehículo:', err);
      setApiError(err.message || 'Error al eliminar el vehículo.');
    } finally {
      setIsSubmitLoading(false);
    }
  };

  // Filtrar vehículos
  const filteredVehicles = vehicles.filter((vehicle) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      (vehicle.placa || '').toLowerCase().includes(query) ||
      (vehicle.marca || '').toLowerCase().includes(query) ||
      (vehicle.modelo || '').toLowerCase().includes(query);

    const matchesStatus = statusFilter
      ? vehicle.estado_vehiculo === statusFilter
      : true;

    const matchesType = typeFilter
      ? vehicle.tipo_vehiculo === typeFilter
      : true;

    return matchesSearch && matchesStatus && matchesType;
  });

  // Paginación
  const totalItems = filteredVehicles.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  const currentItems = filteredVehicles.slice(
    indexOfFirstItem,
    indexOfLastItem
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, typeFilter]);

  // Obtener fotografía principal
  const getPrimaryImage = (vehicle) => {
    return (
      vehicle.imagenes?.find((image) => image.es_principal) ||
      vehicle.imagenes?.[0]
    );
  };

  // Obtener estado del vehículo
  const getStatusInfo = (vehicle) => {
    return (
      VEHICLE_STATUSES.find(
        (status) => status.value === vehicle.estado_vehiculo
      ) || {
        label: vehicle.estado_vehiculo || 'Sin estado',
        variant: 'neutral'
      }
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 w-full">

      {/* ENCABEZADO */}
      <PageHeader
        title={t('vehicles.title', 'Gestión de Flota Vehicular')}
        subtitle={t(
          'vehicles.subtitle',
          'Supervisión de unidades, kilometraje, mantenimiento y capacidad operativa.'
        )}
        badge={
          <Badge variant="primary" pulse size="xs">
            {vehicles.length} Unidades
          </Badge>
        }
        actions={
          <Button
            variant="primary"
            onClick={handleOpenCreate}
            className="flex items-center justify-center gap-2 w-full sm:w-auto cursor-pointer"
          >
            <Plus size={18} />
            {t('vehicles.addBtn', 'Registrar Vehículo')}
          </Button>
        }
      />

      {/* BARRA DE FILTROS */}
      <div className="flex flex-col lg:flex-row gap-3 bg-v-dark-soft p-4 rounded-2xl border border-v-dark-border shadow-sm">

        <div className="relative flex-1 w-full">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-v-gray"
          />

          <input
            type="text"
            placeholder={t(
              'vehicles.placeholderSearch',
              'Buscar por placa, marca o modelo...'
            )}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-v-dark border border-v-dark-border focus:border-primary text-v-white text-sm pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 transition-all font-medium"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">

          <div className="flex items-center gap-1.5 bg-v-dark border border-v-dark-border px-3 py-2.5 rounded-xl shrink-0">
            <SlidersHorizontal size={15} className="text-v-gray" />
            <span className="text-v-gray text-xs font-bold uppercase font-mono">
              Filtros:
            </span>
          </div>

          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-44"
          >
            <option value="">Todos los Estados</option>
            {VEHICLE_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </Select>

          <Select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full sm:w-44"
          >
            <option value="">Todos los Tipos</option>
            {VEHICLE_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </Select>
        </div>

        {/* CAMBIAR VISTA */}
        <div className="flex items-center gap-1 rounded-xl border border-v-dark-border bg-v-dark p-1 self-start md:self-auto">

          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer',
              viewMode === 'list'
                ? 'bg-primary text-white shadow'
                : 'text-v-gray hover:text-v-white'
            )}
            title="Vista en filas"
          >
            <List size={16} />
            Filas
          </button>

          <button
            type="button"
            onClick={() => setViewMode('cards')}
            aria-pressed={viewMode === 'cards'}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer',
              viewMode === 'cards'
                ? 'bg-primary text-white shadow'
                : 'text-v-gray hover:text-v-white'
            )}
            title="Vista en tarjetas"
          >
            <Grid2X2 size={16} />
            Tarjetas
          </button>
        </div>
      </div>

      {/* CONTENIDO PRINCIPAL */}
      {isLoading ? (

        <div className="flex flex-col items-center justify-center min-h-[350px] bg-v-dark-soft border border-v-dark-border rounded-2xl p-12">
          <div className="h-10 w-10 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-v-gray text-sm font-medium">
            Cargando flota vehicular...
          </p>
        </div>

      ) : filteredVehicles.length === 0 ? (

        <EmptyState
          icon={Truck}
          title="No se encontraron vehículos"
          description="No existen registros vehiculares que coincidan con los filtros seleccionados."
          action={
            search || statusFilter || typeFilter ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('');
                  setTypeFilter('');
                }}
                className="cursor-pointer"
              >
                Limpiar Filtros
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={handleOpenCreate}
                className="cursor-pointer"
              >
                <Plus size={16} className="mr-1.5" />
                Registrar Primer Vehículo
              </Button>
            )
          }
        />

      ) : (

        <>

          {/* VISTA DE TARJETAS */}
          {viewMode === 'cards' ? (

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

              {currentItems.map((vehicle) => {
                const statusInfo = getStatusInfo(vehicle);
                const primaryImage = getPrimaryImage(vehicle);

                return (
                  <article
                    key={vehicle.id_vehiculo}
                    className="overflow-hidden rounded-2xl border border-v-dark-border bg-v-dark-soft shadow-lg transition-all hover:-translate-y-1 hover:border-primary/40"
                  >

                    <div className="relative h-52 sm:h-56 bg-v-dark">

                      {primaryImage ? (
                        <img
                          src={`${API_BASE_URL}${primaryImage.url_imagen}`}
                          alt={`Vehículo ${vehicle.placa}`}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-v-gray">
                          <Truck size={42} />
                          <span className="text-xs">
                            Sin fotografía
                          </span>
                        </div>
                      )}

                      <span className="absolute left-3 top-3 rounded-lg border border-v-dark-border bg-v-dark/90 px-3 py-1.5 font-mono text-xs font-extrabold text-primary backdrop-blur">
                        {vehicle.placa}
                      </span>

                      <div className="absolute right-3 top-3">
                        <Badge
                          variant={statusInfo.variant}
                          pulse={statusInfo.pulse}
                        >
                          {statusInfo.label}
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-4 p-5">

                      <div>
                        <h3 className="text-lg font-extrabold text-v-white">
                          {vehicle.marca} {vehicle.modelo}
                        </h3>

                        <p className="mt-1 text-xs font-medium text-v-gray">
                          {vehicle.tipo_vehiculo} · {vehicle.anio} ·{' '}
                          {vehicle.color || 'Color no especificado'}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3 border-y border-v-dark-border py-3">

                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-v-gray">
                            Capacidad
                          </p>

                          <p className="mt-1 text-sm font-semibold text-v-white">
                            {vehicle.capacidad_pasajeros} pasajeros
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-v-gray">
                            Kilometraje
                          </p>

                          <p className="mt-1 text-sm font-semibold text-v-white">
                            {Number(vehicle.kilometraje_actual || 0).toLocaleString()} km
                          </p>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2">

                        <button
                          onClick={() => handleOpenEdit(vehicle)}
                          className="inline-flex items-center gap-2 rounded-xl border border-v-dark-border px-3 py-2 text-xs font-semibold text-v-gray transition-colors hover:bg-v-dark hover:text-v-white cursor-pointer"
                          title="Editar vehículo"
                        >
                          <Edit2 size={15} />
                          Editar
                        </button>

                        <button
                          onClick={() => handleOpenDelete(vehicle)}
                          className="inline-flex items-center gap-2 rounded-xl border border-red-500/20 px-3 py-2 text-xs font-semibold text-red-400 transition-colors hover:bg-red-500/10 cursor-pointer"
                          title="Eliminar vehículo"
                        >
                          <Trash2 size={15} />
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

          ) : (

            /* VISTA DE FILAS */
            <div className="bg-v-dark-soft border border-v-dark-border rounded-2xl overflow-hidden shadow-xl">

              <div className="overflow-x-auto w-full custom-scrollbar">

                <table className="w-full text-left border-collapse min-w-[750px]">

                  <thead>
                    <tr className="border-b border-v-dark-border bg-v-dark/40 text-xs font-bold uppercase text-v-gray font-mono tracking-wider">
                      <th className="p-4">Placa</th>
                      <th className="p-4">Vehículo</th>
                      <th className="p-4">Año / Color</th>
                      <th className="p-4">Tipo / Capacidad</th>
                      <th className="p-4">Kilometraje</th>
                      <th className="p-4">Estado Operativo</th>
                      <th className="p-4 text-right">Acciones</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-v-dark-border">

                    {currentItems.map((vehicle) => {
                      const statusInfo = getStatusInfo(vehicle);
                      const primaryImage = getPrimaryImage(vehicle);

                      return (
                        <tr
                          key={vehicle.id_vehiculo}
                          className="hover:bg-v-dark/30 transition-colors group"
                        >

                          <td className="p-4">

                            {primaryImage ? (
                              <img
                                src={`${API_BASE_URL}${primaryImage.url_imagen}`}
                                alt={`Vehículo ${vehicle.placa}`}
                                className="w-16 h-12 object-cover rounded-lg border border-v-dark-border mb-2"
                                loading="lazy"
                              />
                            ) : (
                              <div className="w-16 h-12 rounded-lg border border-dashed border-v-dark-border flex items-center justify-center text-v-gray mb-2">
                                <Truck size={18} />
                              </div>
                            )}

                            <span className="font-mono text-xs font-extrabold px-3 py-1.5 bg-v-dark border border-v-dark-border rounded-lg text-primary shadow-sm">
                              {vehicle.placa}
                            </span>
                          </td>

                          <td className="p-4">
                            <div className="font-bold text-v-white text-sm">
                              {vehicle.marca}
                            </div>

                            <div className="text-v-gray text-xs mt-0.5 font-medium">
                              {vehicle.modelo}
                            </div>
                          </td>

                          <td className="p-4">
                            <div className="text-v-white text-sm font-semibold">
                              {vehicle.anio}
                            </div>

                            <div className="text-v-gray text-xs mt-0.5">
                              {vehicle.color || 'No especificado'}
                            </div>
                          </td>

                          <td className="p-4">
                            <div className="text-v-white text-sm font-medium">
                              {vehicle.tipo_vehiculo}
                            </div>

                            <div className="text-v-gray text-xs mt-0.5">
                              {vehicle.capacidad_pasajeros} pasajeros
                            </div>
                          </td>

                          <td className="p-4">
                            <div className="text-v-white text-sm font-bold font-mono">
                              {Number(vehicle.kilometraje_actual || 0).toLocaleString()} km
                            </div>

                            <div className="text-[11px] text-v-gray mt-0.5 font-mono">
                              Límite:{' '}
                              {Number(
                                vehicle.kilometraje_limite_mantenimiento || 0
                              ).toLocaleString()} km
                            </div>
                          </td>

                          <td className="p-4">
                            <Badge
                              variant={statusInfo.variant}
                              pulse={statusInfo.pulse}
                            >
                              {statusInfo.label}
                            </Badge>
                          </td>

                          <td className="p-4 text-right">
                            <div className="flex justify-end gap-2">

                              <button
                                onClick={() => handleOpenEdit(vehicle)}
                                className="p-2 hover:bg-v-dark border border-transparent hover:border-v-dark-border rounded-xl text-v-gray hover:text-v-white transition-all cursor-pointer"
                                title="Editar Vehículo"
                              >
                                <Edit2 size={16} />
                              </button>

                              <button
                                onClick={() => handleOpenDelete(vehicle)}
                                className="p-2 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 rounded-xl text-v-gray hover:text-red-400 transition-all cursor-pointer"
                                title="Eliminar Vehículo"
                              >
                                <Trash2 size={16} />
                              </button>

                            </div>
                          </td>
                        </tr>
                      );
                    })}

                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PAGINACIÓN */}
          {totalPages > 1 && (
            <div className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3 border border-v-dark-border rounded-2xl bg-v-dark-soft text-xs text-v-gray font-medium">

              <span>
                Mostrando{' '}
                <strong className="text-v-white">
                  {indexOfFirstItem + 1}
                </strong>{' '}
                a{' '}
                <strong className="text-v-white">
                  {Math.min(indexOfLastItem, totalItems)}
                </strong>{' '}
                de{' '}
                <strong className="text-v-white">
                  {totalItems}
                </strong>{' '}
                vehículos
              </span>

              <div className="flex items-center gap-2">

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((page) => Math.max(page - 1, 1))
                  }
                  disabled={currentPage === 1}
                  className="cursor-pointer"
                >
                  <ChevronLeft size={16} />
                  Anterior
                </Button>

                <span className="px-2 font-mono font-bold text-v-white">
                  {currentPage} / {totalPages}
                </span>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(page + 1, totalPages)
                    )
                  }
                  disabled={currentPage === totalPages}
                  className="cursor-pointer"
                >
                  Siguiente
                  <ChevronRight size={16} />
                </Button>

              </div>
            </div>
          )}

        </>
      )}

      {/* MODAL CREAR / EDITAR VEHÍCULO */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4">

          <div className="bg-v-dark-soft border border-v-dark-border rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">

            {/* CABECERA DEL MODAL */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-v-dark-border bg-v-dark/50">

              <div>
                <h3 className="text-lg font-bold text-v-white">
                  {currentVehicle
                    ? 'Editar Vehículo'
                    : 'Registrar Nuevo Vehículo'}
                </h3>

                <p className="text-xs text-v-gray mt-1">
                  {currentVehicle
                    ? 'Actualice los datos de la unidad vehicular.'
                    : 'Ingrese los datos del nuevo vehículo.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                disabled={isSubmitLoading}
                className="text-v-gray hover:text-v-white p-2 rounded-lg transition cursor-pointer"
                aria-label="Cerrar formulario"
              >
                <X size={20} />
              </button>
            </div>

            {/* FORMULARIO */}
            <form
              onSubmit={handleFormSubmit}
              className="p-6 overflow-y-auto space-y-5 custom-scrollbar"
            >

              {apiError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs font-medium flex items-start gap-2">
                  <AlertTriangle size={16} className="shrink-0" />
                  <span>{apiError}</span>
                </div>
              )}

              {/* FOTOGRAFÍAS */}
              <div className="space-y-3">

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-v-gray font-mono">
                    Fotografías del vehículo
                  </label>

                  <p className="mt-1 text-xs text-v-gray">
                    Consulta las fotografías guardadas o agrega nuevas imágenes.
                  </p>
                </div>

                {/* FOTOGRAFÍAS EXISTENTES */}
                {currentVehicle?.imagenes?.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">

                    {currentVehicle.imagenes.map((image) => (
                      <div
                        key={image.id_imagen}
                        className="relative overflow-hidden rounded-xl border border-v-dark-border bg-v-dark"
                      >

                        <img
                          src={`${API_BASE_URL}${image.url_imagen}`}
                          alt={`Fotografía de ${currentVehicle.placa}`}
                          className="h-28 w-full object-cover"
                        />

                        {image.es_principal && (
                          <span className="absolute left-2 top-2 rounded-md bg-primary px-2 py-1 text-[10px] font-bold text-white">
                            Principal
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteVehicleImage(image)}
                          disabled={
                            deletingImageIds.includes(image.id_imagen) ||
                            isSubmitLoading
                          }
                          className="absolute right-2 top-2 rounded-lg border border-red-500/30 bg-v-dark/90 p-2 text-red-400 transition-colors hover:bg-red-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                          title="Eliminar fotografía"
                        >
                          {deletingImageIds.includes(image.id_imagen) ? (
                            <span className="block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                          ) : (
                            <Trash2 size={15} />
                          )}
                        </button>

                      </div>
                    ))}

                  </div>
                )}

                {/* NUEVAS FOTOGRAFÍAS */}
                {selectedImagePreviews.length > 0 && (
                  <div>

                    <p className="mb-2 text-xs font-semibold text-primary">
                      Nuevas fotografías ({selectedImagePreviews.length})
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">

                      {selectedImagePreviews.map((preview, index) => (
                        <div
                          key={`${preview.name}-${index}`}
                          className="relative overflow-hidden rounded-xl border border-primary/30 bg-v-dark"
                        >

                          <img
                            src={preview.url}
                            alt={preview.name}
                            className="h-28 w-full object-cover"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              setSelectedImages((prev) =>
                                prev.filter(
                                  (_, imageIndex) => imageIndex !== index
                                )
                              )
                            }
                            disabled={isSubmitLoading}
                            className="absolute right-2 top-2 rounded-lg border border-red-500/30 bg-v-dark/90 p-2 text-red-400 transition-colors hover:bg-red-500 hover:text-white disabled:opacity-50"
                            title="Quitar fotografía"
                          >
                            <X size={15} />
                          </button>

                          <span className="block truncate px-2 py-1.5 text-[10px] text-v-gray">
                            {preview.name}
                          </span>

                        </div>
                      ))}

                    </div>
                  </div>
                )}

                {/* SUBIR FOTOGRAFÍAS */}
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-v-dark-border bg-v-dark px-4 py-3 text-sm font-semibold text-v-gray transition-colors hover:border-primary hover:text-primary">

                  <Plus size={17} />
                  Subir fotografías

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={isSubmitLoading}
                    onChange={handleImageSelection}
                    className="hidden"
                  />
                </label>

                <p className="text-xs text-v-gray">
                  Formatos permitidos: JPG, PNG o WEBP. Máximo 10 MB por imagen.
                </p>

              </div>

              {/* DATOS DEL VEHÍCULO */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {/* PLACA */}
                <div>
                  <label className="block text-xs font-semibold text-v-gray mb-1 uppercase font-mono">
                    Placa *
                  </label>

                  <input
                    type="text"
                    name="placa"
                    value={formData.placa}
                    onChange={handleInputChange}
                    placeholder="ABC-123"
                    disabled={!!currentVehicle}
                    className={cn(
                      'w-full bg-v-dark border rounded-xl px-3.5 py-2.5 text-sm text-v-white uppercase font-mono focus:border-primary focus:outline-none',
                      formErrors.placa
                        ? 'border-red-500'
                        : 'border-v-dark-border',
                      currentVehicle && 'opacity-60 cursor-not-allowed'
                    )}
                  />

                  {formErrors.placa && (
                    <span className="text-red-400 text-[11px] mt-1 block">
                      {formErrors.placa}
                    </span>
                  )}
                </div>

                {/* TIPO */}
                <div>
                  <label className="block text-xs font-semibold text-v-gray mb-1 uppercase font-mono">
                    Tipo de Vehículo *
                  </label>

                  <Select
                    name="tipo_vehiculo"
                    value={formData.tipo_vehiculo}
                    onChange={handleInputChange}
                    className="w-full"
                  >
                    {VEHICLE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </Select>
                </div>

                {/* MARCA */}
                <div>
                  <label className="block text-xs font-semibold text-v-gray mb-1 uppercase font-mono">
                    Marca *
                  </label>

                  <input
                    type="text"
                    name="marca"
                    value={formData.marca}
                    onChange={handleInputChange}
                    placeholder="Ej. Toyota"
                    className={cn(
                      'w-full bg-v-dark border rounded-xl px-3.5 py-2.5 text-sm text-v-white focus:border-primary focus:outline-none',
                      formErrors.marca
                        ? 'border-red-500'
                        : 'border-v-dark-border'
                    )}
                  />

                  {formErrors.marca && (
                    <span className="text-red-400 text-[11px] mt-1 block">
                      {formErrors.marca}
                    </span>
                  )}
                </div>

                {/* MODELO */}
                <div>
                  <label className="block text-xs font-semibold text-v-gray mb-1 uppercase font-mono">
                    Modelo *
                  </label>

                  <input
                    type="text"
                    name="modelo"
                    value={formData.modelo}
                    onChange={handleInputChange}
                    placeholder="Ej. Hilux"
                    className={cn(
                      'w-full bg-v-dark border rounded-xl px-3.5 py-2.5 text-sm text-v-white focus:border-primary focus:outline-none',
                      formErrors.modelo
                        ? 'border-red-500'
                        : 'border-v-dark-border'
                    )}
                  />

                  {formErrors.modelo && (
                    <span className="text-red-400 text-[11px] mt-1 block">
                      {formErrors.modelo}
                    </span>
                  )}
                </div>

                {/* AÑO */}
                <div>
                  <label className="block text-xs font-semibold text-v-gray mb-1 uppercase font-mono">
                    Año *
                  </label>

                  <input
                    type="number"
                    name="anio"
                    value={formData.anio}
                    onChange={handleInputChange}
                    placeholder="2023"
                    className={cn(
                      'w-full bg-v-dark border rounded-xl px-3.5 py-2.5 text-sm text-v-white focus:border-primary focus:outline-none',
                      formErrors.anio
                        ? 'border-red-500'
                        : 'border-v-dark-border'
                    )}
                  />

                  {formErrors.anio && (
                    <span className="text-red-400 text-[11px] mt-1 block">
                      {formErrors.anio}
                    </span>
                  )}
                </div>

                {/* COLOR */}
                <div>
                  <label className="block text-xs font-semibold text-v-gray mb-1 uppercase font-mono">
                    Color
                  </label>

                  <input
                    type="text"
                    name="color"
                    value={formData.color}
                    onChange={handleInputChange}
                    placeholder="Blanco"
                    className="w-full bg-v-dark border border-v-dark-border rounded-xl px-3.5 py-2.5 text-sm text-v-white focus:border-primary focus:outline-none"
                  />
                </div>

                {/* CAPACIDAD */}
                <div>
                  <label className="block text-xs font-semibold text-v-gray mb-1 uppercase font-mono">
                    Capacidad Pasajeros *
                  </label>

                  <input
                    type="number"
                    name="capacidad_pasajeros"
                    value={formData.capacidad_pasajeros}
                    onChange={handleInputChange}
                    placeholder="5"
                    className={cn(
                      'w-full bg-v-dark border rounded-xl px-3.5 py-2.5 text-sm text-v-white focus:border-primary focus:outline-none',
                      formErrors.capacidad_pasajeros
                        ? 'border-red-500'
                        : 'border-v-dark-border'
                    )}
                  />

                  {formErrors.capacidad_pasajeros && (
                    <span className="text-red-400 text-[11px] mt-1 block">
                      {formErrors.capacidad_pasajeros}
                    </span>
                  )}
                </div>

                {/* ESTADO */}
                <div>
                  <label className="block text-xs font-semibold text-v-gray mb-1 uppercase font-mono">
                    Estado Operativo *
                  </label>

                  <Select
                    name="estado_vehiculo"
                    value={formData.estado_vehiculo}
                    onChange={handleInputChange}
                    className="w-full"
                  >
                    {VEHICLE_STATUSES.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </Select>
                </div>

                {/* KILOMETRAJE ACTUAL */}
                <div>
                  <label className="block text-xs font-semibold text-v-gray mb-1 uppercase font-mono">
                    Kilometraje Actual (km) *
                  </label>

                  <input
                    type="number"
                    name="kilometraje_actual"
                    value={formData.kilometraje_actual}
                    onChange={handleInputChange}
                    placeholder="0"
                    className={cn(
                      'w-full bg-v-dark border rounded-xl px-3.5 py-2.5 text-sm text-v-white font-mono focus:border-primary focus:outline-none',
                      formErrors.kilometraje_actual
                        ? 'border-red-500'
                        : 'border-v-dark-border'
                    )}
                  />

                  {formErrors.kilometraje_actual && (
                    <span className="text-red-400 text-[11px] mt-1 block">
                      {formErrors.kilometraje_actual}
                    </span>
                  )}
                </div>

                {/* LÍMITE DE MANTENIMIENTO */}
                <div>
                  <label className="block text-xs font-semibold text-v-gray mb-1 uppercase font-mono">
                    Límite Mantenimiento (km) *
                  </label>

                  <input
                    type="number"
                    name="kilometraje_limite_mantenimiento"
                    value={formData.kilometraje_limite_mantenimiento}
                    onChange={handleInputChange}
                    placeholder="10000"
                    className={cn(
                      'w-full bg-v-dark border rounded-xl px-3.5 py-2.5 text-sm text-v-white font-mono focus:border-primary focus:outline-none',
                      formErrors.kilometraje_limite_mantenimiento
                        ? 'border-red-500'
                        : 'border-v-dark-border'
                    )}
                  />

                  {formErrors.kilometraje_limite_mantenimiento && (
                    <span className="text-red-400 text-[11px] mt-1 block">
                      {formErrors.kilometraje_limite_mantenimiento}
                    </span>
                  )}
                </div>

                {/* DOCUMENTACIÓN */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-v-gray mb-1 uppercase font-mono">
                    Documentación
                  </label>

                  <input
                    type="text"
                    name="documentacion_vehiculo"
                    value={formData.documentacion_vehiculo}
                    onChange={handleInputChange}
                    placeholder="SOAT vigencia 2026"
                    className="w-full bg-v-dark border border-v-dark-border rounded-xl px-3.5 py-2.5 text-sm text-v-white focus:border-primary focus:outline-none"
                  />
                </div>

              </div>

              {/* BOTONES DEL FORMULARIO */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-v-dark-border">

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsFormOpen(false)}
                  disabled={isSubmitLoading}
                  className="cursor-pointer"
                >
                  Cancelar
                </Button>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={isSubmitLoading}
                  className="cursor-pointer"
                >
                  {isSubmitLoading
                    ? 'Guardando...'
                    : currentVehicle
                      ? 'Guardar Cambios'
                      : 'Registrar Vehículo'}
                </Button>

              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CONFIRMAR ELIMINACIÓN */}
      {isDeleteOpen && vehicleToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">

          <div className="bg-v-dark-soft border border-v-dark-border rounded-2xl w-full max-w-md p-6 space-y-6 shadow-2xl animate-in zoom-in-95 duration-200">

            <div className="flex gap-4">

              <div className="h-12 w-12 rounded-2xl bg-red-500/10 text-red-500 border border-red-500/20 flex items-center justify-center shrink-0">
                <AlertTriangle size={24} />
              </div>

              <div>
                <h3 className="text-lg font-bold text-v-white">
                  ¿Confirmar eliminación?
                </h3>

                <p className="text-xs text-v-gray mt-1.5 leading-relaxed">
                  Está a punto de eliminar el vehículo con placa{' '}
                  <strong className="text-v-white font-bold font-mono">
                    {vehicleToDelete.placa}
                  </strong>{' '}
                  ({vehicleToDelete.marca} {vehicleToDelete.modelo}).
                  Esta acción no se puede deshacer.
                </p>
              </div>

            </div>

            {apiError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs">
                {apiError}
              </div>
            )}

            <div className="flex justify-end gap-3">

              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsDeleteOpen(false);
                  setVehicleToDelete(null);
                  setApiError('');
                }}
                disabled={isSubmitLoading}
                className="cursor-pointer"
              >
                Cancelar
              </Button>

              <Button
                type="button"
                variant="primary"
                onClick={handleConfirmDelete}
                disabled={isSubmitLoading}
                className="bg-red-600 hover:bg-red-500 text-white cursor-pointer"
              >
                {isSubmitLoading ? 'Eliminando...' : 'Sí, Eliminar'}
              </Button>

            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Vehicles;
