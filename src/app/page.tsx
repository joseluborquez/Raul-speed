"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { guardarCarrito, leerCarrito, type ItemCotizacion } from "@/lib/carrito";
import { calcularSobrecargoCarrito } from "@/lib/sobrecargoEnvio";
import { useConfigFiltroEnvio } from "@/lib/useConfigFiltroEnvio";
import { Carrito } from "./_components/Carrito";
import { Cotizador } from "./_components/Cotizador";
import { InfoBoxes } from "./_components/InfoBoxes";
import { WhatsAppFloat } from "./_components/WhatsAppFloat";
import styles from "./page.module.css";

export default function Home() {
  const router = useRouter();

  const [items, setItems] = useState<ItemCotizacion[]>([]);
  const [costoLogisticaClp, setCostoLogisticaClp] = useState(0);
  const configFiltro = useConfigFiltroEnvio();
  // Hasta restaurar el carrito guardado no se escribe nada, para no pisarlo
  // con el carrito vacío del primer render.
  const [carritoRestaurado, setCarritoRestaurado] = useState(false);

  useEffect(() => {
    // localStorage no existe en SSR: se lee tras el mount para evitar un
    // mismatch de hidratación.
    /* eslint-disable react-hooks/set-state-in-effect */
    const guardado = leerCarrito();
    if (guardado) {
      setItems(guardado.items);
      setCostoLogisticaClp(guardado.costoLogisticaClp);
    }
    setCarritoRestaurado(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!carritoRestaurado) return;
    guardarCarrito({ items, costoLogisticaClp });
  }, [items, costoLogisticaClp, carritoRestaurado]);

  function agregarAlCarrito(item: ItemCotizacion) {
    setItems((prev) => {
      // El mismo N° de parte se acumula en una sola línea del carrito en
      // vez de duplicarse como líneas separadas.
      const yaExiste = prev.some((i) => i.partNumber === item.partNumber);
      if (yaExiste) {
        return prev.map((i) =>
          i.partNumber === item.partNumber ? { ...i, cantidad: i.cantidad + item.cantidad } : i,
        );
      }
      return [...prev, item];
    });
  }

  function quitarItem(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  function cambiarCantidadItem(id: string, delta: number) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, cantidad: Math.max(1, item.cantidad + delta) } : item,
      ),
    );
  }

  function procederAlPago() {
    if (calcularSobrecargoCarrito(items, configFiltro).resultado === "alerta_whatsapp") return;
    guardarCarrito({ items, costoLogisticaClp });
    router.push("/checkout");
  }

  return (
    <>
      <header className={styles.topbar}>
        <div className={styles.topbarBrand}>
          Raul<span>Speed</span>
        </div>
        <div className={styles.topbarDivider} />
        <div className={styles.topbarSub}>Cotizador de Repuestos</div>
      </header>

      <div className={styles.main}>
        <div className={styles.heading}>
          <div className={styles.headingTag}>Repuestos OEM</div>
          <h1>
            Cotizador de
            <br />
            <em>Repuestos Japoneses</em>
          </h1>
          <p>Importación directa · Precio en Peso Chileno</p>
        </div>

        <p className={styles.tagline}>
          Tu repuesto en <span className={styles.taglineHighlight}>semanas</span>, no en meses
        </p>
        <div className={styles.taglineDivider} />

        <div className={styles.trustRow}>
          <span className={styles.trustItem}>
            <span className={styles.trustCheck}>✓</span> Repuestos 100% originales garantizados
          </span>
          <span className={styles.trustItem}>
            <span className={styles.trustCheck}>✓</span> Entrega en 15 a 30 días hábiles
          </span>
          <span className={styles.trustItem}>
            <span className={styles.trustCheck}>✓</span> Envío con seguimiento
          </span>
        </div>

        <Cotizador
          onCotizado={setCostoLogisticaClp}
          onAgregarAlCarrito={agregarAlCarrito}
        />

        <Carrito
          items={items}
          costoLogisticaClp={costoLogisticaClp}
          config={configFiltro}
          onQuitarItem={quitarItem}
          onCambiarCantidad={cambiarCantidadItem}
          onProcederAlPago={procederAlPago}
        />

        {/* Avisos de onboarding SIEMPRE debajo del carrito, para que la
            tarjeta "Repuestos agregados" quede primero al agregar un ítem. */}
        <InfoBoxes />
      </div>

      <footer className={styles.footer}>
        <span>Raulspeed</span> · Importación directa de repuestos originales
      </footer>


      <WhatsAppFloat />
    </>
  );
}
