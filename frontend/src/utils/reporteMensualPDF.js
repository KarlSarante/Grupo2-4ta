const MARGEN = 15;
const ANCHO = 180;
const DERECHA = MARGEN + ANCHO;
const LIMITE_INFERIOR = 272;
const INICIO_CONTINUACION = 35;

const COLORES = {
  identidad: "#104D3D",
  texto: "#374151",
  secundario: "#64748B",
  positivo: "#176B45",
  negativo: "#B91C1C",
  advertencia: "#A16207",
  alertaAlta: "#C2410C",
  alterno: "#F2F6F3",
  separador: "#E1E9E4",
  balanceFondo: "#E7F2EB",
  balanceBorde: "#CBDED1",
  blanco: "#FFFFFF",
};

const ESTADOS_PRESUPUESTO = {
  normal: {
    texto: "Normal",
    color: COLORES.positivo,
  },
  medio: {
    texto: "Advertencia",
    color: COLORES.advertencia,
  },
  alto: {
    texto: "Alerta alta",
    color: COLORES.alertaAlta,
  },
  agotado: {
    texto: "Agotado",
    color: COLORES.negativo,
  },
  excedido: {
    texto: "Excedido",
    color: COLORES.negativo,
  },
};

const moneda = new Intl.NumberFormat("es-DO", {
  style: "currency",
  currency: "DOP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const porcentaje = new Intl.NumberFormat("es-DO", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const periodo = new Intl.DateTimeFormat("es-DO", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function formatearMoneda(monto, mostrarPositivo = false) {
  const valor = Number(monto);

  if (!Number.isFinite(valor)) {
    throw new Error("Monto no válido para el reporte.");
  }

  const texto = moneda.format(Math.abs(valor)).replace(/\u00a0/g, " ");
  const signo = valor < 0 ? "-" : valor > 0 && mostrarPositivo ? "+" : "";

  return `${signo}${texto}`;
}

function formatearFecha(fecha) {
  const [anio, mes, dia] = String(fecha).slice(0, 10).split("-");
  return `${dia}/${mes}/${anio}`;
}

function formatearFechaGeneracion(fecha) {
  return new Intl.DateTimeFormat("es-DO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(fecha);
}

function formatearPeriodo(mes) {
  const texto = periodo.format(new Date(`${mes}-01T00:00:00Z`));

  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function escribir(
  doc,
  texto,
  x,
  y,
  {
    tamano = 10,
    color = COLORES.texto,
    negrita = false,
    align = "left",
  } = {}
) {
  doc.setFont("helvetica", negrita ? "bold" : "normal");
  doc.setFontSize(tamano);
  doc.setTextColor(color);
  doc.text(String(texto), x, y, { align });
}

function dibujarLinea(doc, y, color = COLORES.separador) {
  doc.setDrawColor(color);
  doc.setLineWidth(0.2);
  doc.line(MARGEN, y, DERECHA, y);
}

function dibujarEncabezado(doc, datos) {
  escribir(doc, "FINTRACK", MARGEN, 22, {
    tamano: 20,
    color: COLORES.identidad,
    negrita: true,
  });

  escribir(doc, "Finanzas personales", DERECHA, 17, {
    tamano: 9,
    color: COLORES.secundario,
    align: "right",
  });

  escribir(doc, "Reporte financiero", DERECHA, 22, {
    tamano: 9,
    color: COLORES.secundario,
    align: "right",
  });

  dibujarLinea(doc, 27, COLORES.identidad);

  escribir(doc, "Reporte mensual", MARGEN, 39, {
    tamano: 22,
    color: COLORES.identidad,
    negrita: true,
  });

  escribir(doc, formatearPeriodo(datos.mes), MARGEN, 46, {
    tamano: 12,
  });

  escribir(
    doc,
    `Generado: ${formatearFechaGeneracion(datos.fechaGeneracion)} · Moneda: DOP`,
    MARGEN,
    53,
    {
      tamano: 9,
      color: COLORES.secundario,
    }
  );

  return 64;
}

function dibujarEncabezadoContinuacion(doc, mes) {
  escribir(doc, "FINTRACK", MARGEN, 19, {
    tamano: 13,
    color: COLORES.identidad,
    negrita: true,
  });

  escribir(
    doc,
    `Reporte mensual · ${formatearPeriodo(mes)}`,
    DERECHA,
    19,
    {
      tamano: 9,
      color: COLORES.secundario,
      align: "right",
    }
  );

  dibujarLinea(doc, 23, COLORES.identidad);
}

function asegurarEspacio(doc, y, espacio) {
  if (y + espacio <= LIMITE_INFERIOR) {
    return y;
  }

  doc.addPage();
  return INICIO_CONTINUACION;
}

function dibujarTituloSeccion(doc, titulo, y) {
  escribir(doc, titulo, MARGEN, y, {
    tamano: 13,
    color: COLORES.identidad,
    negrita: true,
  });
}

function colorResultado(valor) {
  return valor > 0
    ? COLORES.positivo
    : valor < 0
      ? COLORES.negativo
      : COLORES.texto;
}

function dibujarCuadreMensual(doc, cuadre, y) {
  dibujarTituloSeccion(doc, "01  Cuadre mensual", y);

  const filas = [
    {
      etiqueta: "Balance inicial",
      valor: formatearMoneda(cuadre.balanceInicial),
      color: COLORES.texto,
    },
    {
      etiqueta: "Ingresos",
      valor: formatearMoneda(cuadre.ingresos, true),
      color: COLORES.positivo,
    },
    {
      etiqueta: "Gastos",
      valor: formatearMoneda(-Math.abs(cuadre.gastos)),
      color: COLORES.negativo,
    },
    {
      etiqueta: "Resultado mensual",
      valor: formatearMoneda(cuadre.resultadoMensual, true),
      color: colorResultado(cuadre.resultadoMensual),
    },
    {
      etiqueta: "Estado",
      valor: cuadre.textoEstado,
      color: colorResultado(cuadre.resultadoMensual),
    },
  ];

  let posicion = y + 8;

  for (const fila of filas) {
    escribir(doc, fila.etiqueta, MARGEN + 2, posicion);

    escribir(doc, fila.valor, DERECHA - 2, posicion, {
      color: fila.color,
      align: "right",
    });

    dibujarLinea(doc, posicion + 2.5);
    posicion += 7;
  }

  const inicioBalance = posicion - 1;

  doc.setFillColor(COLORES.balanceFondo);
  doc.setDrawColor(COLORES.balanceBorde);
  doc.setLineWidth(0.2);

  doc.roundedRect(
    MARGEN,
    inicioBalance,
    ANCHO,
    13,
    2,
    2,
    "FD"
  );

  escribir(doc, "Balance final", MARGEN + 4, inicioBalance + 8, {
    tamano: 11,
    color: COLORES.identidad,
    negrita: true,
  });

  escribir(
    doc,
    formatearMoneda(cuadre.balanceFinal),
    DERECHA - 4,
    inicioBalance + 8,
    {
      tamano: 13,
      color: COLORES.identidad,
      negrita: true,
      align: "right",
    }
  );

  return inicioBalance + 23;
}

function opcionesTabla(y, titulo) {
  return {
    startY: y,
    margin: {
      top: INICIO_CONTINUACION,
      right: MARGEN,
      bottom: 25,
      left: MARGEN,
    },
    tableWidth: ANCHO,
    theme: "striped",
    showHead: "everyPage",
    pageBreak: "auto",
    rowPageBreak: "avoid",
    styles: {
      font: "helvetica",
      fontSize: 9,
      textColor: COLORES.texto,
      cellPadding: 2,
      overflow: "linebreak",
      valign: "middle",
      lineWidth: 0,
    },
    headStyles: {
      fillColor: COLORES.identidad,
      textColor: COLORES.blanco,
      fontStyle: "bold",
    },
    bodyStyles: {
      fillColor: COLORES.blanco,
    },
    alternateRowStyles: {
      fillColor: COLORES.alterno,
    },
    willDrawPage: (evento) => {
      if (evento.pageNumber > 1) {
        escribir(
          evento.doc,
          `${titulo} (continuación)`,
          MARGEN,
          30,
          {
            tamano: 10,
            color: COLORES.identidad,
            negrita: true,
          }
        );
      }
    },
  };
}

function dibujarTotal(doc, y, cantidad, nombre) {
  const posicion = asegurarEspacio(doc, y + 5, 4);

  escribir(doc, `Total: ${cantidad} ${nombre}`, DERECHA, posicion, {
    tamano: 9,
    color: COLORES.secundario,
    align: "right",
  });

  return posicion + 12;
}

function dibujarTransacciones(doc, autoTable, transacciones, y) {
  const titulo = "02  Detalle de transacciones";
  const inicio = asegurarEspacio(doc, y, transacciones.length ? 35 : 20);

  dibujarTituloSeccion(doc, titulo, inicio);

  if (transacciones.length === 0) {
    escribir(
      doc,
      "No existen transacciones para el mes seleccionado.",
      MARGEN,
      inicio + 8
    );

    return dibujarTotal(doc, inicio + 8, 0, "transacciones");
  }

  const filas = transacciones.map((transaccion) => {
    const ingreso = transaccion.tipo === "ingreso";
    const monto = Math.abs(transaccion.monto);

    return [
      formatearFecha(transaccion.fecha),
      transaccion.descripcion,
      transaccion.categoria,
      ingreso ? "Ingreso" : "Gasto",
      formatearMoneda(ingreso ? monto : -monto, ingreso),
    ];
  });

  autoTable(doc, {
    ...opcionesTabla(inicio + 5, titulo),
    head: [["Fecha", "Descripción", "Categoría", "Tipo", "Monto"]],
    body: filas,
    columnStyles: {
      0: { cellWidth: 25 },
      1: { cellWidth: 57 },
      2: { cellWidth: 39 },
      3: { cellWidth: 23 },
      4: { cellWidth: 36, halign: "right" },
    },
    didParseCell: (evento) => {
      if (evento.section === "body" && evento.column.index === 4) {
        const transaccion = transacciones[evento.row.index];

        evento.cell.styles.textColor =
          transaccion.tipo === "ingreso"
            ? COLORES.positivo
            : COLORES.negativo;
      }
    },
  });

  return dibujarTotal(
    doc,
    doc.lastAutoTable.finalY,
    transacciones.length,
    "transacciones"
  );
}

function dibujarPresupuestos(doc, autoTable, presupuestos, y) {
  const titulo = "03  Cumplimiento de presupuestos";
  const inicio = asegurarEspacio(doc, y, presupuestos.length ? 35 : 20);

  dibujarTituloSeccion(doc, titulo, inicio);

  if (presupuestos.length === 0) {
    escribir(
      doc,
      "No existen presupuestos para el mes seleccionado.",
      MARGEN,
      inicio + 8
    );

    dibujarTotal(doc, inicio + 8, 0, "presupuestos");
    return;
  }

  const filas = presupuestos.map((presupuesto) => {
    const estado = ESTADOS_PRESUPUESTO[presupuesto.estado];

    if (!estado) {
      throw new Error("Estado presupuestario no válido.");
    }

    return [
      presupuesto.categoria,
      formatearMoneda(presupuesto.limiteCentavos / 100),
      formatearMoneda(presupuesto.gastadoCentavos / 100),
      `${porcentaje.format(presupuesto.porcentaje)}%`,
      estado.texto,
    ];
  });

  autoTable(doc, {
    ...opcionesTabla(inicio + 5, titulo),
    head: [["Categoría", "Límite", "Gastado", "Consumo", "Estado"]],
    body: filas,
    columnStyles: {
      0: { cellWidth: 46 },
      1: { cellWidth: 35, halign: "right" },
      2: { cellWidth: 35, halign: "right" },
      3: { cellWidth: 27, halign: "right" },
      4: { cellWidth: 37 },
    },
    didParseCell: (evento) => {
      if (evento.section === "body" && evento.column.index === 4) {
        const presupuesto = presupuestos[evento.row.index];

        evento.cell.styles.textColor =
          ESTADOS_PRESUPUESTO[presupuesto.estado].color;
      }
    },
  });

  dibujarTotal(
    doc,
    doc.lastAutoTable.finalY,
    presupuestos.length,
    "presupuestos"
  );
}

function dibujarPiePagina(doc, mes) {
  const totalPaginas = doc.getNumberOfPages();

  for (let pagina = 1; pagina <= totalPaginas; pagina += 1) {
    doc.setPage(pagina);

    if (pagina > 1) {
      dibujarEncabezadoContinuacion(doc, mes);
    }

    dibujarLinea(doc, 277);

    escribir(doc, "FINTRACK · Finanzas personales", MARGEN, 282, {
      tamano: 8,
      color: COLORES.secundario,
    });

    escribir(doc, `Página ${pagina} de ${totalPaginas}`, DERECHA, 282, {
      tamano: 8,
      color: COLORES.secundario,
      align: "right",
    });
  }
}

export async function generarReporteMensualPDF(datosReporte) {
  const { jsPDF } = await import("jspdf");
  const { autoTable } = await import("jspdf-autotable");

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  let y = dibujarEncabezado(doc, datosReporte);

  y = dibujarCuadreMensual(doc, datosReporte.cuadre, y);

  y = dibujarTransacciones(
    doc,
    autoTable,
    datosReporte.transacciones,
    y
  );

  dibujarPresupuestos(
    doc,
    autoTable,
    datosReporte.presupuestos,
    y
  );

  dibujarPiePagina(doc, datosReporte.mes);

  doc.save(`FINTRACK-Reporte-${datosReporte.mes}.pdf`);
}
