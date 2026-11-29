import { useEffect, useMemo, useRef, useState } from "react";
import IngresoForm from "./IngresoForm.jsx";
import GastoForm from "./GastoForm.jsx";
import PresupuestosPanel from "./PresupuestosPanel.jsx";
import { obtenerNotificaciones } from "../services/presupuestoService.js";
import MetasFinancierasPanel from "./MetasFinancierasPanel.jsx";
import CategoriasPanel from "./CategoriasPanel.jsx";
import Dashboard from "../components/dashboard/Dashboard.jsx";
import "./FinancePanel.css";
import { obtenerIngresos } from "../services/ingresoService.js";
import { editarTransaccion, eliminarTransaccion, obtenerTransacciones } from "../services/financeService.js";
import { obtenerCategorias } from "../services/categoriaService.js";
import {
  consultarLimiteGastos,
  actualizarLimiteGastos,
} from "../services/limiteGastosService.js";
import { obtenerGastos } from "../services/gastoService.js";

// HU004 / #64: Panel financiero y navegación visual.
function FinancePanel({ usuario, token, onLogout }) {
  const [pestanaActiva, setPestanaActiva] = useState(() => {
  const guardada = sessionStorage.getItem("finanzas-pestana");

  return ["resumen", "ingresos", "gastos", "historial", "presupuestos", "metas", "categorias"].includes(guardada)
    ? guardada
    : "resumen";
});

  const [vistaIngresos, setVistaIngresos] = useState("listado");

  // HU005: Vista activa dentro de la pestaña de gastos.
  const [vistaGastos, setVistaGastos] = useState(() => {
    const guardada = sessionStorage.getItem("finanzas-vista-gastos");

    return ["listado", "formulario"].includes(guardada)
      ? guardada
      : "listado";
  });
  const [menuPerfilAbierto, setMenuPerfilAbierto] = useState(false);
  const [menuAlertasAbierto, setMenuAlertasAbierto] = useState(false);
  const [notificaciones, setNotificaciones] = useState([]);
  const [cargandoNotificaciones, setCargandoNotificaciones] = useState(false);
  const [errorNotificaciones, setErrorNotificaciones] = useState("");
  const [recargaNotificaciones, setRecargaNotificaciones] = useState(0);
  const referenciaAlertas = useRef(null);
  const [guardandoModalIngreso, setGuardandoModalIngreso] = useState(false);
  const referenciaDialogoIngreso = useRef(null);
  const [guardandoModalGasto, setGuardandoModalGasto] = useState(false);
  const [avisosPresupuesto, setAvisosPresupuesto] = useState([]);
  const [advertenciaPresupuesto, setAdvertenciaPresupuesto] = useState("");
  const referenciaDialogoGasto = useRef(null);
  const referenciaAbrirGasto = useRef(null);
  const referenciaAbrirIngreso = useRef(null);
  const referenciaPerfil = useRef(null);
  // HU006: Historial general de ingresos y gastos.
  const [transacciones, setTransacciones] = useState([]);
  const [cargandoTransacciones, setCargandoTransacciones] = useState(false);
  const [errorTransacciones, setErrorTransacciones] = useState("");
  const [limiteGastos, setLimiteGastos] = useState(null);
  const [cargandoLimite, setCargandoLimite] = useState(false);
  const [errorLimite, setErrorLimite] = useState("");
  // HU006: Paginación del historial general de transacciones.
  const [paginaTransacciones, setPaginaTransacciones] = useState(1);
  const transaccionesPorPagina = 6;
  const referenciaDialogoTransaccion = useRef(null);
  const [transaccionEditando, setTransaccionEditando] = useState(null);
  const [categoriasTransaccion, setCategoriasTransaccion] = useState([]);
  const [formularioTransaccion, setFormularioTransaccion] = useState({
    categoria_id: "",
    monto: "",
    fecha: "",
    descripcion: "",
  });
  const [guardandoTransaccion, setGuardandoTransaccion] = useState(false);
  const [errorEdicionTransaccion, setErrorEdicionTransaccion] = useState("");
  const referenciaDialogoEliminacion = useRef(null);
  const [transaccionEliminando, setTransaccionEliminando] = useState(null);
  const [guardandoEliminacion, setGuardandoEliminacion] = useState(false);
  const [errorEliminacion, setErrorEliminacion] = useState("");
  const [mensajeEliminacion, setMensajeEliminacion] = useState("");
  const [mesSeleccionado, setMesSeleccionado] = useState(() => {
    const hoy = new Date();
    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;
  });
  const [mesInicialPresupuestos, setMesInicialPresupuestos] =
    useState(null);

  const [contenedorReporte, setContenedorReporte] = useState(null);

  // Mes maximo permitido.
  const hoySelector = new Date();
  const mesActual = `${hoySelector.getFullYear()}-${String(
    hoySelector.getMonth() + 1
  ).padStart(2, "0")}`;


  const transaccionesDelMes = useMemo(
    () => transacciones.filter((transaccion) =>
      String(transaccion.fecha ?? "").slice(0, 7) === mesSeleccionado
    ),
    [transacciones, mesSeleccionado]
  );



  useEffect(() => {
    if (!["resumen", "historial"].includes(pestanaActiva)) return;

    let activo = true;

    async function cargarTransacciones() {
      setCargandoTransacciones(true);
      setErrorTransacciones("");

      try {
        const datos = await obtenerTransacciones(token);

        if (activo) {
          setTransacciones(datos);
        }
      } catch (error) {
        if (activo) {
          setErrorTransacciones(
            error.message || "No se pudieron consultar las transacciones."
          );
        }
      } finally {
        if (activo) {
          setCargandoTransacciones(false);
        }
      }
    }

    cargarTransacciones();

    return () => {
      activo = false;
    };
  }, [pestanaActiva, token]);

  // Limite de gastos del usuario autenticado.
  useEffect(() => {
    if (pestanaActiva !== "resumen") return;

    let activo = true;

    async function cargarLimite() {
      setCargandoLimite(true);
      setErrorLimite("");
      setLimiteGastos(null);

      try {
        const limite = await consultarLimiteGastos(token);
        if (activo) setLimiteGastos(limite);
      } catch (error) {
        if (activo) {
          setErrorLimite(
            error.message || "No se pudo consultar el limite de gastos."
          );
        }
      } finally {
        if (activo) setCargandoLimite(false);
      }
    }

    cargarLimite();

    return () => {
      activo = false;
    };
  }, [pestanaActiva, token]);

  async function guardarLimiteGastos(monto) {
    setErrorLimite("");

    try {
      const limite = await actualizarLimiteGastos(monto, token);
      setLimiteGastos(limite);
      return limite;
    } catch (error) {
      setErrorLimite(
        error.message || "No se pudo actualizar el limite de gastos."
      );
      throw error;
    }
  }
  // HU004 / #66: Confirmación después de registrar un ingreso.
  const [mensajeIngreso, setMensajeIngreso] = useState("");
  const [mensajeGasto, setMensajeGasto] = useState("");

  const [gastos, setGastos] = useState([]);
  const [cargandoGastos, setCargandoGastos] = useState(false);
  const [errorGastos, setErrorGastos] = useState("");
  const [recargaGastos, setRecargaGastos] = useState(0);

  // HU005: Paginación del historial de gastos.
  const [paginaGastos, setPaginaGastos] = useState(1);
  const gastosPorPagina = 6;

  // HU004 / #66: Historial de ingresos del usuario autenticado.
  const [ingresos, setIngresos] = useState([]);
  const [cargandoIngresos, setCargandoIngresos] = useState(true);
  const [errorIngresos, setErrorIngresos] = useState("");
  const [recargaIngresos, setRecargaIngresos] = useState(0);

  // HU004 / #66: Paginación del historial de ingresos.
  const [paginaIngresos, setPaginaIngresos] = useState(1);
  const ingresosPorPagina = 6;

  // Conservar la pestaña activa al actualizar la página.
  useEffect(() => {
    sessionStorage.setItem("finanzas-pestana", pestanaActiva);
  }, [pestanaActiva]);

  // El modal no se restaura tras recargar la pagina.
  useEffect(() => {
    sessionStorage.setItem("finanzas-vista-ingresos", "listado");
  }, []);

  // HU005: Conservar la vista de gastos al actualizar la página.
  useEffect(() => {
    sessionStorage.setItem("finanzas-vista-gastos", vistaGastos);
  }, [vistaGastos]);
  // HU004 / #66: Cargar el historial de ingresos del usuario autenticado.
  useEffect(() => {
    if (pestanaActiva !== "ingresos" || vistaIngresos !== "listado") {
      return;
    }

    let activo = true;

    async function cargarIngresos() {
      setCargandoIngresos(true);
      setErrorIngresos("");

      try {
        const sesion = JSON.parse(
          localStorage.getItem("sesion") ||
          sessionStorage.getItem("sesion") ||
          "null"
        );

        if (!sesion?.token) {
          throw new Error(
            "La sesión ha expirado. Inicia sesión nuevamente."
          );
        }

        const datos = await obtenerIngresos(sesion.token);

        if (activo) {
          setIngresos(datos);
        }
      } catch (error) {
        if (activo) {
          setIngresos([]);
          setErrorIngresos(
            error.message || "No se pudieron cargar los ingresos."
          );
        }
      } finally {
        if (activo) {
          setCargandoIngresos(false);
        }
      }
    }

    cargarIngresos();

    return () => {
      activo = false;
    };
  }, [pestanaActiva, vistaIngresos, recargaIngresos]);

  // HU005: Cargar el historial de gastos del usuario autenticado.
  useEffect(() => {
    if (pestanaActiva !== "gastos" || vistaGastos !== "listado") {
      return;
    }

    let activo = true;

    async function cargarGastos() {
      setCargandoGastos(true);
      setErrorGastos("");

      try {
        const datos = await obtenerGastos();

        if (activo) {
          setGastos(datos);
        }
      } catch (error) {
        if (activo) {
          setGastos([]);
          setErrorGastos(
            error.message || "No se pudieron cargar los gastos."
          );
        }
      } finally {
        if (activo) {
          setCargandoGastos(false);
        }
      }
    }

    cargarGastos();

    return () => {
      activo = false;
    };
  }, [pestanaActiva, vistaGastos, recargaGastos]);

  // Consultar el historial al abrir la campana.
  useEffect(() => {
    if (!menuAlertasAbierto) return;

    let activo = true;

    setNotificaciones([]);
    setErrorNotificaciones("");
    setCargandoNotificaciones(true);

    async function consultarAlertas() {
      try {
        const respuesta = await obtenerNotificaciones();

        if (!activo) return;

        if (!respuesta || !Array.isArray(respuesta.notificaciones)) {
          throw new Error("La respuesta de notificaciones no es válida.");
        }

        setNotificaciones(respuesta.notificaciones);
      } catch (error) {
        if (activo) {
          setErrorNotificaciones(
            error.message || "No se pudieron consultar las notificaciones."
          );
        }
      } finally {
        if (activo) setCargandoNotificaciones(false);
      }
    }

    consultarAlertas();

    return () => {
      activo = false;
    };
  }, [menuAlertasAbierto, recargaNotificaciones, token]);

  // Cerrar alertas al pulsar fuera o Escape.
  useEffect(() => {
    if (!menuAlertasAbierto) return;

    function manejarClickExterior(evento) {
      if (
        referenciaAlertas.current &&
        !referenciaAlertas.current.contains(evento.target)
      ) {
        setMenuAlertasAbierto(false);
      }
    }

    function manejarTecla(evento) {
      if (evento.key === "Escape") {
        setMenuAlertasAbierto(false);
      }
    }

    document.addEventListener("pointerdown", manejarClickExterior);
    document.addEventListener("keydown", manejarTecla);

    return () => {
      document.removeEventListener("pointerdown", manejarClickExterior);
      document.removeEventListener("keydown", manejarTecla);
    };
  }, [menuAlertasAbierto]);
  // Cerrar el menú al hacer clic fuera o presionar Escape.
  useEffect(() => {
    if (!menuPerfilAbierto) {
      return;
    }

    function manejarClickExterior(evento) {
      if (
        referenciaPerfil.current &&
        !referenciaPerfil.current.contains(evento.target)
      ) {
        setMenuPerfilAbierto(false);
      }
    }

    function manejarTecla(evento) {
      if (evento.key === "Escape") {
        setMenuPerfilAbierto(false);
      }
    }

    document.addEventListener("pointerdown", manejarClickExterior);
    document.addEventListener("keydown", manejarTecla);

    return () => {
      document.removeEventListener("pointerdown", manejarClickExterior);
      document.removeEventListener("keydown", manejarTecla);
    };
  }, [menuPerfilAbierto]);

  // Modal nativo: fondo bloqueado y foco dentro del dialogo.
  useEffect(() => {
    if (pestanaActiva !== "ingresos" || vistaIngresos !== "formulario") return;

    const dialogo = referenciaDialogoIngreso.current;
    if (!dialogo) return;

    if (!dialogo.open) dialogo.showModal();

    dialogo.querySelector("#ingreso-monto")?.focus();

    return () => {
      if (dialogo.open) dialogo.close();
      referenciaAbrirIngreso.current?.focus();
    };
  }, [pestanaActiva, vistaIngresos]);

  // Modal Registrar gasto.
  useEffect(() => {
    if (pestanaActiva !== "gastos" || vistaGastos !== "formulario") return;

    const dialogo = referenciaDialogoGasto.current;
    if (!dialogo) return;

    if (!dialogo.open) dialogo.showModal();
    dialogo.querySelector("#gasto-monto")?.focus();

    return () => {
      if (dialogo.open) dialogo.close();
      referenciaAbrirGasto.current?.focus();
    };
  }, [pestanaActiva, vistaGastos]);

  function cerrarModalGasto() {
    if (guardandoModalGasto) return;
    setVistaGastos("listado");
  }
  function cerrarModalIngreso() {
    if (guardandoModalIngreso) return;
    setVistaIngresos("listado");
  }

  useEffect(() => {
    if (!transaccionEditando) return;

    const dialogo = referenciaDialogoTransaccion.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
    dialogo?.querySelector("#transaccion-monto")?.focus();

    return () => {
      if (dialogo?.open) dialogo.close();
    };
  }, [transaccionEditando]);

  async function abrirEdicionTransaccion(transaccion) {
    setErrorEdicionTransaccion("");
    setTransaccionEditando(transaccion);
    setFormularioTransaccion({
      categoria_id: String(transaccion.categoria_id),
      monto: String(transaccion.monto),
      fecha: String(transaccion.fecha).slice(0, 10),
      descripcion: transaccion.descripcion ?? "",
    });

    try {
      const categorias = await obtenerCategorias(token, transaccion.tipo);
      setCategoriasTransaccion(categorias);
    } catch (error) {
      setCategoriasTransaccion([]);
      setErrorEdicionTransaccion(
        error.message || "No se pudieron cargar las categorías."
      );
    }
  }

  function cerrarEdicionTransaccion() {
    if (guardandoTransaccion) return;
    setTransaccionEditando(null);
    setCategoriasTransaccion([]);
    setErrorEdicionTransaccion("");
  }

  function cambiarFormularioTransaccion(evento) {
    const { name, value } = evento.target;
    setFormularioTransaccion((actual) => ({ ...actual, [name]: value }));
  }

  async function guardarEdicionTransaccion(evento) {
    evento.preventDefault();
    if (!transaccionEditando || guardandoTransaccion) return;

    setErrorEdicionTransaccion("");
    const monto = Number(formularioTransaccion.monto);
    if (!Number.isFinite(monto) || monto <= 0 || monto > 9999999999.99 ||
        Math.abs(monto * 100 - Math.round(monto * 100)) >= 1e-6) {
      setErrorEdicionTransaccion("Ingresa un monto válido mayor que cero con hasta dos decimales.");
      return;
    }
    if (!formularioTransaccion.categoria_id) {
      setErrorEdicionTransaccion("Selecciona una categoría.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(formularioTransaccion.fecha)) {
      setErrorEdicionTransaccion("Selecciona una fecha válida.");
      return;
    }

    setGuardandoTransaccion(true);
    try {
      const actualizada = await editarTransaccion(
        transaccionEditando.id,
        {
          categoria_id: Number(formularioTransaccion.categoria_id),
          monto,
          fecha: formularioTransaccion.fecha,
          descripcion: formularioTransaccion.descripcion,
        },
        token
      );

      const categoria = categoriasTransaccion.find(
        (item) => Number(item.id) === Number(actualizada.categoria_id)
      );
      setTransacciones((actuales) =>
        actuales.map((item) =>
          item.id === actualizada.id
            ? {
                ...item,
                ...actualizada,
                categoria: categoria?.nombre || item.categoria,
                categoria_nombre: categoria?.nombre || item.categoria_nombre,
              }
            : item
        )
      );
      setRecargaIngresos((anterior) => anterior + 1);
      setRecargaGastos((anterior) => anterior + 1);
      try {
        const transaccionesActualizadas = await obtenerTransacciones(token);
        setTransacciones(transaccionesActualizadas);
      } catch {
        // La actualización local conserva una vista usable si falla el refresco completo.
      }
      setTransaccionEditando(null);
      setCategoriasTransaccion([]);
    } catch (error) {
      setErrorEdicionTransaccion(
        error.message || "No se pudo actualizar la transacción."
      );
    } finally {
      setGuardandoTransaccion(false);
    }
  }

  useEffect(() => {
    if (!transaccionEliminando) return;

    const dialogo = referenciaDialogoEliminacion.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
    dialogo?.querySelector("#cancelar-eliminacion-transaccion")?.focus();

    return () => {
      if (dialogo?.open) dialogo.close();
    };
  }, [transaccionEliminando]);

  function solicitarEliminacionTransaccion(transaccion) {
    setErrorEliminacion("");
    setMensajeEliminacion("");
    setTransaccionEliminando(transaccion);
  }

  function cancelarEliminacionTransaccion() {
    if (guardandoEliminacion) return;
    setTransaccionEliminando(null);
    setErrorEliminacion("");
  }

  async function confirmarEliminacionTransaccion() {
    if (!transaccionEliminando || guardandoEliminacion) return;

    setGuardandoEliminacion(true);
    setErrorEliminacion("");

    try {
      const respuesta = await eliminarTransaccion(transaccionEliminando.id, token);
      const idEliminado = transaccionEliminando.id;

      setTransacciones((actuales) =>
        actuales.filter((transaccion) => transaccion.id !== idEliminado)
      );
      setIngresos((actuales) =>
        actuales.filter((transaccion) => transaccion.id !== idEliminado)
      );
      setGastos((actuales) =>
        actuales.filter((transaccion) => transaccion.id !== idEliminado)
      );
      setRecargaIngresos((anterior) => anterior + 1);
      setRecargaGastos((anterior) => anterior + 1);
      setMensajeEliminacion(
        respuesta.mensaje || "Transacción eliminada correctamente."
      );
      setTransaccionEliminando(null);
    } catch (error) {
      setErrorEliminacion(
        error.message || "No se pudo eliminar la transacción."
      );
    } finally {
      setGuardandoEliminacion(false);
    }
  }

  function cerrarSesion() {
    sessionStorage.removeItem("finanzas-pestana");
    sessionStorage.removeItem("finanzas-vista-ingresos");
    sessionStorage.removeItem("finanzas-vista-gastos");
    onLogout();
  }

  function abrirHistorialCompleto() {
    setPaginaTransacciones(1);
    cambiarPestana("historial");
  }

  function abrirPresupuestosDesdeDashboard() {
    setMesInicialPresupuestos(mesSeleccionado);
    cambiarPestana("presupuestos");
  }

  function abrirPresupuestosDesdeSidebar() {
    setMesInicialPresupuestos(null);
    cambiarPestana("presupuestos");
  }

  function cambiarPestana(pestana) {
    setMensajeIngreso("");
    setPestanaActiva(pestana);
    setVistaIngresos("listado");
    setVistaGastos("listado");
    setMensajeGasto("");
  }

  // HU004 / #66: Regresar al listado despues de agregar un ingreso y actualizar los ingresos.
  function manejarIngresoRegistrado(mensaje) {
    setGuardandoModalIngreso(false);
    setMensajeIngreso(mensaje || "Ingreso registrado correctamente.");
    setPaginaIngresos(1);
    setRecargaIngresos((anterior) => anterior + 1);
    setPestanaActiva("ingresos");
    setVistaIngresos("listado");
  }

  // HU004 / #66: Regresar al listado despues de agregar un gasto y actualizar los gastos.
  function manejarGastoRegistrado(mensaje, alertas = [], advertencia = "") {
    setAvisosPresupuesto(Array.isArray(alertas) ? alertas : []);
    setAdvertenciaPresupuesto(advertencia);
    setGuardandoModalGasto(false);
    setMensajeGasto(mensaje || "Gasto registrado correctamente.");
    setPestanaActiva("gastos");
    setVistaGastos("listado");
    setRecargaGastos((anterior) => anterior + 1);
    setPaginaGastos(1);
  }

  // HU004 / #66: Calcular los registros visibles por página.
  const totalIngresos = ingresos.length;

  const totalPaginasIngresos = Math.max(
    1,
    Math.ceil(totalIngresos / ingresosPorPagina)
  );

  const paginaActualIngresos = Math.min(
    Math.max(1, paginaIngresos),
    totalPaginasIngresos
  );

  const indiceInicialIngresos =
    (paginaActualIngresos - 1) * ingresosPorPagina;

  const ingresosVisibles = ingresos.slice(
    indiceInicialIngresos,
    indiceInicialIngresos + ingresosPorPagina
  );

  // HU005: Calcular los gastos visibles por página.
  const totalGastos = gastos.length;

  const totalPaginasGastos = Math.max(
    1,
    Math.ceil(totalGastos / gastosPorPagina)
  );

  const paginaActualGastos = Math.min(
    Math.max(1, paginaGastos),
    totalPaginasGastos
  );

  const indiceInicialGastos =
    (paginaActualGastos - 1) * gastosPorPagina;

  const gastosVisibles = gastos.slice(
    indiceInicialGastos,
    indiceInicialGastos + gastosPorPagina
  );

  // HU006: Calcular las transacciones visibles por página.
  const transaccionesOrdenadas = useMemo(
    () => [...transacciones].sort((a, b) =>
      String(b.fecha ?? "").localeCompare(String(a.fecha ?? ""))
    ),
    [transacciones]
  );

  const totalTransacciones = transaccionesOrdenadas.length;

  const totalPaginasTransacciones = Math.max(
    1,
    Math.ceil(totalTransacciones / transaccionesPorPagina)
  );

  const paginaActualTransacciones = Math.min(
    Math.max(1, paginaTransacciones),
    totalPaginasTransacciones
  );

  const indiceInicialTransacciones =
    (paginaActualTransacciones - 1) * transaccionesPorPagina;

  const transaccionesVisibles = transaccionesOrdenadas.slice(
    indiceInicialTransacciones,
    indiceInicialTransacciones + transaccionesPorPagina
  );

  return (
    <main className="role-panel fintrack-usuario">
      <aside className="fintrack-sidebar" aria-label="Barra lateral de Fintrack">
        <div className="fintrack-marca">
          <span className="fintrack-marca-icono" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="6" width="18" height="15" rx="2" />
              <path d="M3 10h18M7 6V4a2 2 0 0 1 2-2h8" />
              <path d="M16 15h2" />
            </svg>
          </span>
          <strong>Fintrack</strong>
        </div>
        <nav
          className="admin-tabs fintrack-navegacion"
          aria-label="Secciones financieras"
        >
          {[
            { id: "resumen", texto: "Home", icono: "home" },
            { id: "ingresos", texto: "Ingresos", icono: "ingresos" },
            { id: "gastos", texto: "Gastos", icono: "gastos" },
            { id: "categorias", texto: "Categorías", icono: "categorias" },
            { id: "presupuestos", texto: "Presupuestos", icono: "presupuestos" },
            { id: "metas", texto: "Meta financiera", icono: "metas" },
          ].map((pestana) => (
            <button
              key={pestana.id}
              type="button"
              disabled={pestana.pendiente === true}
              className={`admin-tab ${pestanaActiva === pestana.id
                ? "admin-tab-activa"
                : ""
                }`}
              aria-current={
                pestanaActiva === pestana.id
                  ? "page"
                  : undefined
              }
              onClick={() =>
                pestana.id === "presupuestos"
                  ? abrirPresupuestosDesdeSidebar()
                  : cambiarPestana(pestana.id)
              }
            >
              <svg
                className="fintrack-nav-icono"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {pestana.icono === "home" && (
                  <path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z" />
                )}
                {pestana.icono === "ingresos" && (
                  <>
                    <path d="m3 17 7-7 4 4 7-7" />
                    <path d="M15 7h6v6" />
                  </>
                )}
                {pestana.icono === "gastos" && (
                  <path d="M12 3v18m-7-7 7 7 7-7" />
                )}
                {pestana.icono === "categorias" && (
                  <path d="m12 2 9 5-9 5-9-5 9-5zm-9 10 9 5 9-5M3 17l9 5 9-5" />
                )}
                {pestana.icono === "presupuestos" && (
                  <>
                    <rect x="3" y="5" width="18" height="15" rx="2" />
                    <path d="M3 10h18M7 15h4" />
                  </>
                )}
                {pestana.icono === "metas" && (
                  <>
                    <circle cx="12" cy="12" r="9" />
                    <circle cx="12" cy="12" r="5" />
                    <path d="m12 12 8-8" />
                  </>
                )}
              </svg>
              {pestana.texto}
            </button>
          ))}
          <button
            type="button"
            className="fintrack-cerrar-sesion"
            onClick={cerrarSesion}
          >
            <svg
              className="fintrack-nav-icono"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9" />
            </svg>
            Cerrar sesión
          </button>
        </nav>
      </aside>
      <section className="role-card admin-card fintrack-contenido">
        {/* Cabecera compartida visualmente con AdminPanel. */}
        <header className="admin-cabecera fintrack-cabecera-v12">
          <div className="admin-cabecera-info">
            <p className="role-label">Resumen financiero</p>
            {/* SALUDO HOME */}
<h1>{pestanaActiva === "historial" ? "Historial de transacciones" : pestanaActiva === "ingresos" ? "Ingresos" : pestanaActiva === "gastos" ? "Gastos" : pestanaActiva === "presupuestos" ? "Presupuestos" : pestanaActiva === "metas" ? "Meta financiera" : pestanaActiva === "categorias" ? "Categorías" : typeof usuario?.nombre === "string" && usuario.nombre.trim() ? `Bienvenido, ${usuario.nombre.trim()}` : "Bienvenido"}</h1>
            <p>{pestanaActiva === "historial" ? "Consulta todos tus movimientos" : pestanaActiva === "ingresos" ? "Consulta tus ingresos registrados" : pestanaActiva === "gastos" ? "Consulta tus gastos registrados" : pestanaActiva === "presupuestos" ? "Administra tus presupuestos mensuales por categoría" : pestanaActiva === "metas" ? "Consulta tus objetivos de ahorro y aportaciones" : pestanaActiva === "categorias" ? "Administra tus categorías de ingresos y gastos" : "Control de tus finanzas personales"}</p>
          </div>
          {pestanaActiva === "resumen" && (
          <div className="fintrack-selector-mes">
            {/* SELECTOR VISUAL */}
            <button
              type="button"
              className="fintrack-selector-mes-boton"
              onClick={() => {
                const input = document.getElementById("fintrack-mes");
                try {
                  input?.showPicker();
                } catch {
                  input?.focus();
                }
              }}
              aria-label="Seleccionar mes del resumen financiero"
            >
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <rect x="3" y="5" width="18" height="16" rx="2" />
                <path d="M7 3v4M17 3v4M3 10h18" />
              </svg>
              <span className="fintrack-selector-mes-texto">
                {new Intl.DateTimeFormat("en-US", {
                  month: "short",
                  year: "numeric",
                  timeZone: "UTC",
                }).format(new Date(`${mesSeleccionado}-01T12:00:00Z`))}
              </span>
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            <input
              id="fintrack-mes"
              type="month"
              lang="es"
              max={mesActual}
              value={mesSeleccionado}
              onChange={(evento) => {
                const nuevoMes = evento.target.value;
                if (nuevoMes && nuevoMes <= mesActual) {
                  setMesSeleccionado(nuevoMes);
                }
              }}
              tabIndex={-1}
              aria-hidden="true"
              className="fintrack-selector-mes-input"
            />
          </div>
          )}

          {pestanaActiva === "resumen" && (
            <div
              className="fintrack-reporte-contenedor"
              ref={setContenedorReporte}
            />
          )}

          {/* Historial global de alertas presupuestarias. */}
          <div className="admin-perfil fintrack-alertas" ref={referenciaAlertas}>
            <button
              type="button"
              className="admin-perfil-boton"
              aria-label="Historial de alertas"
              aria-expanded={menuAlertasAbierto}
              aria-controls="finanzas-menu-alertas"
              onClick={() => {
                setMenuPerfilAbierto(false);
                setMenuAlertasAbierto((anterior) => !anterior);
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                <path d="M10 21h4" />
              </svg>
            </button>

            {menuAlertasAbierto && (
              <section
                id="finanzas-menu-alertas"
                className="admin-perfil-menu fintrack-alertas-menu"
                aria-label="Historial de alertas"
              >
                <h3>Historial de alertas</h3>

                {cargandoNotificaciones && (
                  <p role="status">Cargando alertas...</p>
                )}

                {!cargandoNotificaciones && errorNotificaciones && (
                  <p role="alert" className="fintrack-alertas-error">
                    {errorNotificaciones}
                  </p>
                )}

                {!cargandoNotificaciones &&
                  !errorNotificaciones &&
                  notificaciones.length === 0 && (
                    <p>No hay alertas registradas.</p>
                  )}

                {!cargandoNotificaciones &&
                  !errorNotificaciones &&
                  notificaciones.length > 0 && (
                    <div className="fintrack-alertas-lista">
                      {notificaciones.map((alerta) => (
                        <article
                          className="fintrack-alertas-item"
                          key={alerta.id}
                        >
                          <h4>{alerta.categoria}</h4>
                          <p>{`Umbral ${alerta.nivel}% · ${alerta.mes}`}</p>
                          <p>
                            {`${new Intl.NumberFormat("es-DO", {
                              style: "currency",
                              currency: "DOP",
                            }).format(Number(alerta.gastado) || 0)} de ${new Intl.NumberFormat("es-DO", {
                              style: "currency",
                              currency: "DOP",
                            }).format(Number(alerta.monto_limite) || 0)}`}
                          </p>
                        </article>
                      ))}
                    </div>
                  )}
              </section>
            )}
          </div>
          {/* Menú de perfil y cierre de sesión. */}
          <div className="admin-perfil" ref={referenciaPerfil}>
            <button
              type="button"
              className="admin-perfil-boton"
              aria-label="Abrir menú de usuario"
              aria-expanded={menuPerfilAbierto}
              aria-controls="finanzas-menu-perfil"
              onClick={() => {
                setMenuAlertasAbierto(false);
                setMenuPerfilAbierto((anterior) => !anterior);
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
              </svg>
            </button>

            {menuPerfilAbierto && (
              <div
                id="finanzas-menu-perfil"
                className="admin-perfil-menu"
              >
                <div className="admin-perfil-info">
                  <strong>{usuario.nombre}</strong>
                  <span>Usuario</span>
                </div>

                <button
                  type="button"
                  className="admin-perfil-salir"
                  onClick={cerrarSesion}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <path d="m16 17 5-5-5-5" />
                    <path d="M21 12H9" />
                  </svg>

                  Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Navegación financiera. */}


        {pestanaActiva === "resumen" && (
          <Dashboard
            transacciones={[...transaccionesDelMes].sort((a, b) =>
              String(b.fecha ?? "").localeCompare(String(a.fecha ?? ""))
            )}
            transaccionesHistoricas={transacciones}
            mesSeleccionado={mesSeleccionado}
            limiteGastos={limiteGastos}
            cargandoLimite={cargandoLimite}
            errorLimite={errorLimite}
            onGuardarLimite={guardarLimiteGastos}
            cargando={cargandoTransacciones}
            error={errorTransacciones}
            onVerHistorial={abrirHistorialCompleto}
            token={token}
            onVerPresupuestos={abrirPresupuestosDesdeDashboard}
            onSesionExpirada={onLogout}
            contenedorReporte={contenedorReporte}
          />
        )}

        {pestanaActiva === "historial" && (
          <section className="admin-seccion historial-seccion">
            {mensajeEliminacion && (
              <p className="ingresos-mensaje-exito" role="status">
                {mensajeEliminacion}
              </p>
            )}

            {cargandoTransacciones ? (
              <p role="status">Cargando transacciones...</p>
            ) : errorTransacciones ? (
              <p role="alert" className="historial-error">
                {errorTransacciones}
              </p>
            ) : totalTransacciones === 0 ? (
              <p role="status">No tienes transacciones registradas.</p>
            ) : (
              <div className="historial-tabla-contenedor">
                <table className="historial-tabla">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Descripción</th>
                      <th>Categoría</th>
                      <th>Tipo</th>
                      <th>Monto</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>

                  <tbody>
                    {transaccionesVisibles.map((transaccion) => (
                      <tr key={transaccion.id}>
                        <td>
                          {String(transaccion.fecha).slice(0, 10)}
                        </td>

                        <td>
                          {transaccion.descripcion || "Sin descripción"}
                        </td>

                        <td>
                          {transaccion.categoria || "Sin categoría"}
                        </td>

                        <td>
                          <span
                            className={`tipo-transaccion tipo-${transaccion.tipo}`}
                          >
                            {transaccion.tipo === "ingreso"
                              ? "Ingreso"
                              : "Gasto"}
                          </span>
                        </td>

                        <td
                          className={
                            transaccion.tipo === "ingreso"
                              ? "fintrack-monto-ingreso"
                              : transaccion.tipo === "gasto"
                                ? "fintrack-monto-gasto"
                                : "fintrack-monto-desconocido"
                          }
                        >
                          {transaccion.tipo === "ingreso"
                            ? "+"
                            : transaccion.tipo === "gasto"
                              ? "-"
                              : ""}
                          {new Intl.NumberFormat("es-DO", {
                            style: "currency",
                            currency: "DOP",
                          }).format(Number(transaccion.monto))}
                        </td>
                        <td>
                          <div className="fintrack-transaccion-acciones">
                            <button
                              type="button"
                              className="categorias-crear-boton fintrack-editar-transaccion"
                              onClick={() => abrirEdicionTransaccion(transaccion)}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="fintrack-eliminar-transaccion"
                              onClick={() => solicitarEliminacionTransaccion(transaccion)}
                            >
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {/* HU006: Paginación del historial general. */}
            {!cargandoTransacciones &&
              !errorTransacciones &&
              totalTransacciones > transaccionesPorPagina && (
                <nav
                  className="usuarios-paginacion ingresos-paginacion fintrack-historial-paginacion" aria-label="Paginación de transacciones"
                >
                  <p className="paginacion-resumen">
                    Mostrando {indiceInicialTransacciones + 1}–
                    {Math.min(
                      indiceInicialTransacciones + transaccionesPorPagina,
                      totalTransacciones
                    )} de {totalTransacciones} transacciones
                  </p>

                  <div className="paginacion-controles">
                    <button
                      type="button"
                      className="paginacion-boton"
                      disabled={paginaActualTransacciones === 1}
                      onClick={() =>
                        setPaginaTransacciones((anterior) =>
                          Math.max(1, anterior - 1)
                        )
                      }
                    >
                      Anterior
                    </button>

                    <span className="paginacion-indicador">
                      Página {paginaActualTransacciones} de {totalPaginasTransacciones}
                    </span>

                    <button
                      type="button"
                      className="paginacion-boton"
                      disabled={paginaActualTransacciones === totalPaginasTransacciones}
                      onClick={() =>
                        setPaginaTransacciones((anterior) =>
                          Math.min(totalPaginasTransacciones, anterior + 1)
                        )
                      }
                    >
                      Siguiente
                    </button>
                  </div>
                </nav>
              )}
          </section>
        )}
        {(pestanaActiva === "historial" || pestanaActiva === "ingresos" || pestanaActiva === "gastos") &&
          transaccionEditando && (
          <dialog
            ref={referenciaDialogoTransaccion}
            className="fintrack-modal-transaccion"
            aria-label="Editar transacción"
            onClick={(evento) => {
              if (guardandoTransaccion) return;
              if (evento.target !== evento.currentTarget) return;

              const rect = evento.currentTarget.getBoundingClientRect();

              const fuera =
                evento.clientX < rect.left ||
                evento.clientX > rect.right ||
                evento.clientY < rect.top ||
                evento.clientY > rect.bottom;

              if (fuera) cerrarEdicionTransaccion();
            }}
            onCancel={(evento) => {
              evento.preventDefault();
              cerrarEdicionTransaccion();
            }}
          >
            <button
              type="button"
              className="fintrack-modal-transaccion-cerrar"
              aria-label="Cerrar edición de transacción"
              onClick={cerrarEdicionTransaccion}
              disabled={guardandoTransaccion}
            >
              ×
            </button>
            <section className="fintrack-edicion-transaccion">
              <h2>{transaccionEditando.tipo === "ingreso" ? "Editar ingreso" : "Editar gasto"}</h2>
              <form onSubmit={guardarEdicionTransaccion} noValidate>
                {errorEdicionTransaccion && (
                  <p role="alert" className="fintrack-edicion-error">
                    {errorEdicionTransaccion}
                  </p>
                )}
                <label className="fintrack-edicion-campo-monto" htmlFor="transaccion-monto">
                  Monto
                  <input
                    id="transaccion-monto"
                    name="monto"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={formularioTransaccion.monto}
                    onChange={cambiarFormularioTransaccion}
                    disabled={guardandoTransaccion}
                    required
                  />
                </label>
                <label className="fintrack-edicion-campo-categoria" htmlFor="transaccion-categoria">
                  Categoría
                  <select
                    id="transaccion-categoria"
                    name="categoria_id"
                    value={formularioTransaccion.categoria_id}
                    onChange={cambiarFormularioTransaccion}
                    disabled={guardandoTransaccion}
                    required
                  >
                    <option value="">Selecciona una categoría</option>
                    {categoriasTransaccion.map((categoria) => (
                      <option key={categoria.id} value={categoria.id}>
                        {categoria.nombre}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="fintrack-edicion-campo-fecha" htmlFor="transaccion-fecha">
                  Fecha
                  <input
                    id="transaccion-fecha"
                    name="fecha"
                    type="date"
                    value={formularioTransaccion.fecha}
                    onChange={cambiarFormularioTransaccion}
                    disabled={guardandoTransaccion}
                    required
                  />
                </label>
                <label className="fintrack-edicion-campo-descripcion" htmlFor="transaccion-descripcion">
                  Descripción
                  <textarea
                    id="transaccion-descripcion"
                    name="descripcion"
                    maxLength="255"
                    value={formularioTransaccion.descripcion}
                    onChange={cambiarFormularioTransaccion}
                    disabled={guardandoTransaccion}
                  />
                </label>
                <div className="fintrack-edicion-acciones">
                  <button
                    type="button"
                    className="paginacion-boton"
                    onClick={cerrarEdicionTransaccion}
                    disabled={guardandoTransaccion}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="categorias-crear-boton"
                    disabled={guardandoTransaccion}
                  >
                    {guardandoTransaccion ? "Guardando..." : "Guardar cambios"}
                  </button>
                </div>
              </form>
            </section>
          </dialog>
        )}
        {/* DIALOGO COMPARTIDO */}
        {transaccionEliminando && (
          <dialog
            ref={referenciaDialogoEliminacion}
            className="fintrack-modal-eliminacion"
            aria-labelledby="fintrack-eliminacion-titulo"
            aria-describedby="fintrack-eliminacion-descripcion"
            onCancel={(evento) => {
              evento.preventDefault();
              if (!guardandoEliminacion) {
                cancelarEliminacionTransaccion();
              }
            }}
            onClick={(evento) => {
              if (guardandoEliminacion) return;
              if (evento.target !== evento.currentTarget) return;

              const rect = evento.currentTarget.getBoundingClientRect();
              const fuera =
                evento.clientX < rect.left ||
                evento.clientX > rect.right ||
                evento.clientY < rect.top ||
                evento.clientY > rect.bottom;

              if (fuera) cancelarEliminacionTransaccion();
            }}
          >
            <section className="fintrack-confirmacion-eliminacion">
              {/* CIERRE DEL DIALOGO */}
              <button
                type="button"
                className="fintrack-eliminacion-cerrar"
                aria-label="Cerrar diálogo"
                onClick={cancelarEliminacionTransaccion}
                disabled={guardandoEliminacion}
              >
                ×
              </button>
              <h2 id="fintrack-eliminacion-titulo">
                {transaccionEliminando.tipo === "ingreso"
                  ? "Eliminar ingreso"
                  : "Eliminar gasto"}
              </h2>

              <p id="fintrack-eliminacion-descripcion">
                ¿Deseas eliminar este{" "}
                {transaccionEliminando.tipo === "ingreso"
                  ? "ingreso"
                  : "gasto"}?
              </p>

              <div className="fintrack-eliminacion-detalle">
                <p>
                  <strong>Descripción:</strong>{" "}
                  {transaccionEliminando.descripcion?.trim() ||
                    "Sin descripción"}
                </p>
                <p>
                  <strong>Monto:</strong>{" "}
                  {new Intl.NumberFormat("es-DO", {
                    style: "currency",
                    currency: "DOP",
                  }).format(Number(transaccionEliminando.monto))}
                </p>
              </div>

              <p>
                Esta acción eliminará permanentemente el{" "}
                {transaccionEliminando.tipo === "ingreso"
                  ? "ingreso"
                  : "gasto"}{" "}
                seleccionado y no se puede deshacer.
              </p>

              {errorEliminacion && (
                <p className="fintrack-eliminacion-error" role="alert">
                  {errorEliminacion}
                </p>
              )}

              <div className="fintrack-eliminacion-acciones">
                <button
                  id="cancelar-eliminacion-transaccion"
                  type="button"
                  className="fintrack-cancelar-eliminacion"
                  onClick={cancelarEliminacionTransaccion}
                  disabled={guardandoEliminacion}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="fintrack-confirmar-eliminacion"
                  onClick={confirmarEliminacionTransaccion}
                  disabled={guardandoEliminacion}
                >
                  {guardandoEliminacion
                    ? "Eliminando..."
                    : "Confirmar eliminación"}
                </button>
              </div>
            </section>
          </dialog>
        )}
        {/* HU004 / #64: Registro de ingresos. */}
        {pestanaActiva === "ingresos" && (
          <>
            {(

              <section className="admin-seccion fintrack-ingresos-v12">
                <div className="ingresos-encabezado">
                  <h2>Mis ingresos</h2>

                  <button
                    type="button"
                    className="categorias-crear-boton"
                    ref={referenciaAbrirIngreso}
                    onClick={() => {
                      setMensajeIngreso("");
                      setGuardandoModalIngreso(false);
                      setVistaIngresos("formulario");
                    }}
                  >
                    + Registrar ingreso
                  </button>
                </div>

                {/* HU004 / #66: Confirmación visible después del registro. */}
                {mensajeIngreso && (
                  <p
                    className="ingresos-mensaje-exito"
                    role="status"
                  >
                    {mensajeIngreso}
                  </p>
                )}
                {mensajeEliminacion && (
                  <p className="ingresos-mensaje-exito" role="status">
                    {mensajeEliminacion}
                  </p>
                )}

                {/* HU004 / #66: Historial de ingresos del usuario. */}
                {cargandoIngresos ? (
                  <p role="status">Cargando ingresos...</p>
                ) : errorIngresos ? (
                  <div role="alert">
                    <p>{errorIngresos}</p>

                    <button
                      type="button"
                      className="categorias-crear-boton"
                      onClick={() =>
                        setRecargaIngresos((anterior) => anterior + 1)
                      }
                    >
                      Reintentar
                    </button>
                  </div>
                ) : ingresos.length === 0 ? (
                  <div className="ingresos-estado-vacio">
                    <h3>Todavía no tienes ingresos registrados</h3>
                    <p>
                      Registra tu primer ingreso para comenzar a llevar
                      el control de tus finanzas.
                    </p>
                  </div>
                ) : (
                  <div className="historial-tabla-contenedor">
                    <table className="historial-tabla">
                      <thead>
                        <tr>
                          <th>Fecha</th>
                          <th>Descripción</th>
                          <th>Categoría</th>
                          <th>Tipo</th>
                          <th>Monto</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>

                      <tbody>
                        {ingresosVisibles.map((ingreso) => (
                          <tr key={ingreso.id}>
                            <td>
                              {String(ingreso.fecha).slice(0, 10)}
                            </td>

                            <td>
                              {ingreso.descripcion || "Sin descripción"}
                            </td>

                            <td>
                              {ingreso.categoria_nombre || "Sin categoría"}
                            </td>

                            <td>
                              <span className="tipo-transaccion tipo-ingreso">
                                Ingreso
                              </span>
                            </td>

                            <td>
                              {new Intl.NumberFormat("es-DO", {
                                style: "currency",
                                currency: "DOP",
                              }).format(Number(ingreso.monto))}
                            </td>
                            <td>
                              <div className="fintrack-transaccion-acciones">
                                <button
                                  type="button"
                                  className="categorias-crear-boton fintrack-editar-transaccion"
                                  onClick={() => abrirEdicionTransaccion({ ...ingreso, tipo: "ingreso" })}
                                >
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  className="fintrack-eliminar-transaccion"
                                  onClick={() => solicitarEliminacionTransaccion(ingreso)}
                                >
                                  Eliminar
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {/* HU004 / #66: Controles de paginación del historial. */}
                {!cargandoIngresos &&
                  !errorIngresos &&
                  totalIngresos > ingresosPorPagina && (
                    <nav
                      className="usuarios-paginacion ingresos-paginacion fintrack-ingresos-paginacion" aria-label="Paginación de ingresos"
                    >
                      <p className="paginacion-resumen">
                        Mostrando {indiceInicialIngresos + 1}–
                        {Math.min(
                          indiceInicialIngresos + ingresosPorPagina,
                          totalIngresos
                        )} de {totalIngresos} ingresos
                      </p>

                      <div className="paginacion-controles">
                        <button
                          type="button"
                          className="paginacion-boton"
                          disabled={paginaActualIngresos === 1}
                          onClick={() =>
                            setPaginaIngresos((anterior) =>
                              Math.max(1, anterior - 1)
                            )
                          }
                        >
                          Anterior
                        </button>

                        <span className="paginacion-indicador">
                          Página {paginaActualIngresos} de {totalPaginasIngresos}
                        </span>

                        <button
                          type="button"
                          className="paginacion-boton"
                          disabled={paginaActualIngresos === totalPaginasIngresos}
                          onClick={() =>
                            setPaginaIngresos((anterior) =>
                              Math.min(totalPaginasIngresos, anterior + 1)
                            )
                          }
                        >
                          Siguiente
                        </button>
                      </div>
                    </nav>
                  )}
              </section>

            )}

            {vistaIngresos === "formulario" && (
              <dialog
                ref={referenciaDialogoIngreso}
                className="fintrack-modal-ingreso"
                aria-label="Registrar ingreso"
                onClick={(evento) => {
                  if (evento.target !== evento.currentTarget) return;

                  const rectangulo =
                    evento.currentTarget.getBoundingClientRect();

                  const fuera =
                    evento.clientX < rectangulo.left ||
                    evento.clientX > rectangulo.right ||
                    evento.clientY < rectangulo.top ||
                    evento.clientY > rectangulo.bottom;

                  if (fuera) cerrarModalIngreso();
                }}
                onCancel={(evento) => {
                  evento.preventDefault();
                  cerrarModalIngreso();
                }}
              >
                <button
                  type="button"
                  className="fintrack-modal-ingreso-cerrar"
                  aria-label="Cerrar formulario de ingreso"
                  disabled={guardandoModalIngreso}
                  onClick={cerrarModalIngreso}
                >
                  ×
                </button>
                <IngresoForm
                  onVolver={cerrarModalIngreso}
                  onIngresoRegistrado={manejarIngresoRegistrado}
                  onEstadoGuardando={setGuardandoModalIngreso}
                />
              </dialog>
            )}
          </>
        )}

        {/* HU005: Registro de gastos. */}
        {pestanaActiva === "gastos" && (
          <>
            {vistaGastos === "listado" && (
              <section className="admin-seccion fintrack-gastos-v12">
                <div className="ingresos-encabezado">
                  <h2>Mis gastos</h2>

                  <button
                    type="button"
                    className="categorias-crear-boton"
                    ref={referenciaAbrirGasto}
                    onClick={() => setVistaGastos("formulario")}
                  >
                    + Registrar gasto
                  </button>
                </div>

                {mensajeGasto && (
                  <p className="ingresos-mensaje-exito" role="status">
                    {mensajeGasto}
                  </p>
                )}
                {mensajeEliminacion && (
                  <p className="ingresos-mensaje-exito" role="status">
                    {mensajeEliminacion}
                  </p>
                )}
                {avisosPresupuesto.length > 0 && (
                  <div role="alert" aria-label="Alertas de presupuesto">
                    {avisosPresupuesto.map((alerta, indice) => (
                      <p className="ingresos-mensaje-exito" key={`${alerta.mes}-${alerta.nivel}-${indice}`}>
                        {`Alerta: alcanzaste el ${alerta.nivel}% de tu presupuesto mensual.`}
                      </p>
                    ))}
                  </div>
                )}
                {advertenciaPresupuesto && (
                  <p role="alert">{advertenciaPresupuesto}</p>
                )}
                {/* HU005: Historial de gastos del usuario. */}
                {cargandoGastos ? (
                  <p role="status">Cargando gastos...</p>
                ) : errorGastos ? (
                  <div role="alert">
                    <p>{errorGastos}</p>

                    <button
                      type="button"
                      className="categorias-crear-boton"
                      onClick={() =>
                        setRecargaGastos((anterior) => anterior + 1)
                      }
                    >
                      Reintentar
                    </button>
                  </div>
                ) : gastos.length === 0 ? (
                  <div className="ingresos-estado-vacio">
                    <h3>Todavía no tienes gastos registrados</h3>
                    <p>
                      Registra tu primer gasto para comenzar a llevar
                      el control de tus finanzas.
                    </p>
                  </div>
                ) : (
                  <div className="historial-tabla-contenedor">
                    <table className="historial-tabla">
                      <thead>
                        <tr>
                          <th>Fecha</th>
                          <th>Descripción</th>
                          <th>Categoría</th>
                          <th>Tipo</th>
                          <th>Monto</th>
                          <th>Acciones</th>
                        </tr>
                      </thead>

                      <tbody>
                        {gastosVisibles.map((gasto) => (
                          <tr key={gasto.id}>
                            <td>{String(gasto.fecha).slice(0, 10)}</td>

                            <td>
                              {gasto.descripcion || "Sin descripción"}
                            </td>

                            <td>
                              {gasto.categoria || "Sin categoría"}
                            </td>

                            <td>
                              <span className="tipo-transaccion tipo-gasto">
                                Gasto
                              </span>
                            </td>

                            <td>
                              {new Intl.NumberFormat("es-DO", {
                                style: "currency",
                                currency: "DOP",
                              }).format(Number(gasto.monto))}
                            </td>
                            <td>
                              <div className="fintrack-transaccion-acciones">
                                <button
                                  type="button"
                                  className="categorias-crear-boton fintrack-editar-transaccion"
                                  onClick={() => abrirEdicionTransaccion({ ...gasto, tipo: "gasto" })}
                                >
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  className="fintrack-eliminar-transaccion"
                                  onClick={() => solicitarEliminacionTransaccion(gasto)}
                                >
                                  Eliminar
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {/* HU005: Paginación del historial de gastos. */}
                {!cargandoGastos &&
                  !errorGastos &&
                  totalGastos > gastosPorPagina && (
                    <nav
                      className="usuarios-paginacion ingresos-paginacion fintrack-gastos-paginacion"
                      aria-label="Paginación de gastos"
                    >
                      <p className="paginacion-resumen">
                        Mostrando {indiceInicialGastos + 1}–
                        {Math.min(
                          indiceInicialGastos + gastosPorPagina,
                          totalGastos
                        )} de {totalGastos} gastos
                      </p>

                      <div className="paginacion-controles">
                        <button
                          type="button"
                          className="paginacion-boton"
                          disabled={paginaActualGastos === 1}
                          onClick={() =>
                            setPaginaGastos((anterior) =>
                              Math.max(1, anterior - 1)
                            )
                          }
                        >
                          Anterior
                        </button>

                        <span className="paginacion-indicador">
                          Página {paginaActualGastos} de {totalPaginasGastos}
                        </span>

                        <button
                          type="button"
                          className="paginacion-boton"
                          disabled={paginaActualGastos === totalPaginasGastos}
                          onClick={() =>
                            setPaginaGastos((anterior) =>
                              Math.min(totalPaginasGastos, anterior + 1)
                            )
                          }
                        >
                          Siguiente
                        </button>
                      </div>
                    </nav>
                  )}
              </section>

            )}

            {vistaGastos === "formulario" && (
              <dialog
                ref={referenciaDialogoGasto}
                className="fintrack-modal-gasto"
                aria-label="Registrar gasto"
                onClick={(evento) => {
                  if (evento.target !== evento.currentTarget) return;

                  const rectangulo =
                    evento.currentTarget.getBoundingClientRect();

                  const fuera =
                    evento.clientX < rectangulo.left ||
                    evento.clientX > rectangulo.right ||
                    evento.clientY < rectangulo.top ||
                    evento.clientY > rectangulo.bottom;

                  if (fuera) cerrarModalGasto();
                }}
                onCancel={(evento) => {
                  evento.preventDefault();
                  cerrarModalGasto();
                }}
              >
                <button
                  type="button"
                  className="fintrack-modal-gasto-cerrar"
                  aria-label="Cerrar formulario de gasto"
                  disabled={guardandoModalGasto}
                  onClick={cerrarModalGasto}
                >
                  ×
                </button>
                <GastoForm
                  onVolver={cerrarModalGasto}
                  onGastoRegistrado={manejarGastoRegistrado}
                  onSesionExpirada={onLogout}
                  onEstadoGuardando={setGuardandoModalGasto}
                />
              </dialog>
            )}
          </>
        )}
        {pestanaActiva === "categorias" && (
          <CategoriasPanel token={token} />
        )}
        {pestanaActiva === "presupuestos" && (
          <PresupuestosPanel
            token={token}
            mesInicial={mesInicialPresupuestos}
            onPresupuestoEliminado={() => {
              setAvisosPresupuesto([]);
              setAdvertenciaPresupuesto("");
              setRecargaNotificaciones((anterior) => anterior + 1)
            }}
          />
        )}

        {pestanaActiva === "metas" && (
          <MetasFinancierasPanel />
        )}
      </section>
    </main>
  );
}

export default FinancePanel;
