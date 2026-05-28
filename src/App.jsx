import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";

const APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbwk1qxw-OFMQTzvsUlu7R9_GJZuP1IZ4yLTkCrAD6WGlRyIj8QoeYmE_7qe1i5vu58w/exec";

const RANKING_URL = `${APPS_SCRIPT_URL}?view=ranking`;

const GROUPS = {
  A: ["México", "Sudáfrica", "Corea del Sur", "República Checa"],
  B: ["Canadá", "Bosnia y Herzegovina", "Catar", "Suiza"],
  C: ["Brasil", "Marruecos", "Haití", "Escocia"],
  D: ["Estados Unidos", "Paraguay", "Australia", "Turquía"],
  E: ["Alemania", "Curazao", "Costa de Marfil", "Ecuador"],
  F: ["Países Bajos", "Japón", "Suecia", "Túnez"],
  G: ["Bélgica", "Egipto", "Irán", "Nueva Zelanda"],
  H: ["España", "Cabo Verde", "Arabia Saudita", "Uruguay"],
  I: ["Francia", "Senegal", "Irak", "Noruega"],
  J: ["Argentina", "Argelia", "Austria", "Jordania"],
  K: ["Portugal", "R. D. del Congo", "Uzbekistán", "Colombia"],
  L: ["Inglaterra", "Croacia", "Ghana", "Panamá"],
};

const GROUP_KEYS = Object.keys(GROUPS);

const r32 = [
  { id: "M73", left: "A2", right: "B2", label: "Ronda 32 - Partido 1" },
  { id: "M74", left: "E1", right: "BYE", label: "E1 pasa directo" },
  { id: "M75", left: "F1", right: "C2", label: "Ronda 32 - Partido 2" },
  { id: "M76", left: "C1", right: "F2", label: "Ronda 32 - Partido 3" },
  { id: "M77", left: "I1", right: "BYE", label: "I1 pasa directo" },
  { id: "M78", left: "E2", right: "I2", label: "Ronda 32 - Partido 4" },
  { id: "M79", left: "A1", right: "BYE", label: "A1 pasa directo" },
  { id: "M80", left: "L1", right: "BYE", label: "L1 pasa directo" },
  { id: "M81", left: "D1", right: "BYE", label: "D1 pasa directo" },
  { id: "M82", left: "G1", right: "BYE", label: "G1 pasa directo" },
  { id: "M83", left: "K2", right: "L2", label: "Ronda 32 - Partido 5" },
  { id: "M84", left: "H1", right: "J2", label: "Ronda 32 - Partido 6" },
  { id: "M85", left: "B1", right: "BYE", label: "B1 pasa directo" },
  { id: "M86", left: "J1", right: "H2", label: "Ronda 32 - Partido 7" },
  { id: "M87", left: "K1", right: "BYE", label: "K1 pasa directo" },
  { id: "M88", left: "D2", right: "G2", label: "Ronda 32 - Partido 8" },
];

const round16 = [
  ["M73", "M75"],
  ["M74", "M77"],
  ["M76", "M78"],
  ["M79", "M80"],
  ["M83", "M84"],
  ["M81", "M82"],
  ["M86", "M88"],
  ["M85", "M87"],
];

function emptyRanking() {
  const obj = {};

  GROUP_KEYS.forEach((groupKey) => {
    obj[groupKey] = {};
    GROUPS[groupKey].forEach((team) => {
      obj[groupKey][team] = "";
    });
  });

  return obj;
}

function getSeeds(rankings) {
  const seeds = {};

  GROUP_KEYS.forEach((groupKey) => {
    const byPosition = Object.entries(rankings[groupKey] || {}).reduce(
      (acc, [team, position]) => {
        if (["1", "2", "3", "4"].includes(String(position))) {
          acc[String(position)] = team;
        }

        return acc;
      },
      {}
    );

    seeds[`${groupKey}1`] = byPosition["1"] || `${groupKey}1`;
    seeds[`${groupKey}2`] = byPosition["2"] || `${groupKey}2`;
  });

  return seeds;
}

function seedName(code, seeds) {
  if (code === "BYE") return "Pasa directo";
  return seeds[code] || code;
}

function GroupPositionSelect({ groupKey, team, rankings, setRankings }) {
  const currentValue = rankings[groupKey][team];

  const usedByOtherTeams = new Set(
    Object.entries(rankings[groupKey])
      .filter(([otherTeam]) => otherTeam !== team)
      .map(([, position]) => position)
      .filter(Boolean)
  );

  const options = ["1", "2", "3", "4"].filter(
    (position) => position === currentValue || !usedByOtherTeams.has(position)
  );

  return (
    <select
      className="w-24 rounded-md border border-slate-300 bg-white px-3 py-2 text-center text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900"
      value={currentValue}
      onChange={(event) => {
        const value = event.target.value;

        setRankings((prev) => ({
          ...prev,
          [groupKey]: {
            ...prev[groupKey],
            [team]: value,
          },
        }));
      }}
    >
      <option value="">Puesto</option>
      {options.map((position) => (
        <option key={position} value={position}>
          {position}°
        </option>
      ))}
    </select>
  );
}

function getGroupError(groupRankings) {
  const values = Object.values(groupRankings).filter(Boolean);

  const repeated = values.find(
    (value, index) => values.indexOf(value) !== index
  );

  if (repeated) return `Hay dos equipos marcados en el puesto ${repeated}.`;

  if (values.length > 0 && values.length < 4) {
    return "Faltan puestos por elegir.";
  }

  const required = ["1", "2", "3", "4"];
  const missing = required.filter((position) => !values.includes(position));

  if (values.length === 4 && missing.length > 0) {
    return `Falta el puesto ${missing.join(", ")}.`;
  }

  return "";
}

function MatchPicker({ title, left, right, value, onPick, auto }) {
  const disabled = auto || !left || !right;

  return (
    <Card className="rounded-2xl shadow-sm border-slate-200">
      <CardContent className="p-4 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {title}
        </div>

        {auto ? (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
            <div className="text-sm text-slate-700">
              Este equipo pasa directo a octavos
            </div>
            <div className="font-bold text-emerald-700 text-lg">{left}</div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {[left, right].map((team) => (
              <Button
                key={team}
                variant={value === team ? "default" : "outline"}
                className="rounded-xl h-auto py-3 whitespace-normal"
                disabled={disabled}
                onClick={() => onPick(team)}
              >
                {team || "Pendiente"}
              </Button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function buildEmailPreview(prediction, finalPair, thirdPair) {
  const { info, bracket } = prediction;

  return `Hola ${info.name || ""},

Tu predicción de la Polla Mundialista El Toke quedó registrada.

Banda: ${info.band || ""}
Campeón: ${bracket.campeon || "Pendiente"}
Final: ${finalPair.left || "Pendiente"} vs ${finalPair.right || "Pendiente"}

Tercer puesto: ${bracket.tercerPuesto || "Pendiente"}
Partido por tercer puesto: ${thirdPair.left || "Pendiente"} vs ${
    thirdPair.right || "Pendiente"
  }

Recuerda: en esta dinámica no se predicen mejores terceros. Por eso algunos equipos pasan directo a octavos dentro del bracket simplificado de El Toke.

¡Gracias por participar!

El Toke`;
}

function formatDate(value) {
  if (!value) return "Sin actualizar";

  try {
    return new Date(value).toLocaleString("es-CO", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return String(value);
  }
}

function RankingScreen() {
  const [ranking, setRanking] = useState([]);
  const [lastUpdate, setLastUpdate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadRanking() {
    try {
      setError("");

      const response = await fetch(RANKING_URL);
      const data = await response.json();

      if (!data.ok) {
        throw new Error(data.message || "No se pudo cargar el ranking.");
      }

      setRanking(data.ranking || []);

      const firstUpdate =
        data.ranking && data.ranking.length > 0
          ? data.ranking[0].ultimaActualizacion
          : "";

      setLastUpdate(firstUpdate);
    } catch (err) {
      console.error(err);
      setError(
        "No pudimos cargar el ranking. Revisa que Apps Script esté implementado con la versión actual."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRanking();

    const interval = setInterval(() => {
      loadRanking();
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const topThree = ranking.slice(0, 3);
  const rest = ranking.slice(3, 12);

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 md:p-10 overflow-hidden">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="text-emerald-400 text-lg md:text-2xl font-black uppercase tracking-[0.25em]">
              El Toke
            </div>
            <h1 className="text-4xl md:text-7xl font-black tracking-tight mt-2">
              Polla Mundialista
            </h1>
            <p className="text-slate-300 text-lg md:text-2xl mt-3">
              Ranking en vivo
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-right">
            <div className="text-slate-400 text-sm uppercase tracking-wide">
              Última actualización
            </div>
            <div className="text-xl md:text-2xl font-bold">
              {formatDate(lastUpdate)}
            </div>
          </div>
        </header>

        {loading && (
          <div className="rounded-3xl bg-white/5 border border-white/10 p-10 text-center text-2xl">
            Cargando ranking...
          </div>
        )}

        {error && (
          <div className="rounded-3xl bg-red-500/10 border border-red-400/30 p-8 text-red-200 text-xl">
            {error}
          </div>
        )}

        {!loading && !error && ranking.length === 0 && (
          <div className="rounded-3xl bg-white/5 border border-white/10 p-10 text-center text-2xl">
            Todavía no hay ranking publicado.
          </div>
        )}

        {!loading && !error && ranking.length > 0 && (
          <>
            <section className="grid md:grid-cols-3 gap-5">
              {topThree.map((item, index) => {
                const medal = index === 0 ? "🏆" : index === 1 ? "🥈" : "🥉";

                return (
                  <motion.div
                    key={`${item.email}-${item.posicion}`}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`rounded-3xl border p-6 md:p-8 ${
                      index === 0
                        ? "bg-emerald-400 text-slate-950 border-emerald-300"
                        : "bg-white/10 border-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="text-5xl">{medal}</div>
                      <div className="text-4xl md:text-5xl font-black">
                        #{item.posicion}
                      </div>
                    </div>

                    <div className="mt-8">
                      <div className="text-3xl md:text-4xl font-black leading-tight">
                        {item.banda || "Sin banda"}
                      </div>
                      <div
                        className={`text-xl mt-2 ${
                          index === 0 ? "text-slate-800" : "text-slate-300"
                        }`}
                      >
                        {item.nombre}
                      </div>
                    </div>

                    <div className="mt-8 flex items-end justify-between">
                      <div>
                        <div
                          className={`text-sm uppercase tracking-wide ${
                            index === 0 ? "text-slate-700" : "text-slate-400"
                          }`}
                        >
                          Puntos
                        </div>
                        <div className="text-6xl md:text-7xl font-black">
                          {item.puntos}
                        </div>
                      </div>

                      <div className="text-right">
                        <div
                          className={`text-xs uppercase tracking-wide ${
                            index === 0 ? "text-slate-700" : "text-slate-400"
                          }`}
                        >
                          Campeón
                        </div>
                        <div className="font-bold text-lg">
                          {item.campeon || "-"}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </section>

            <section className="rounded-3xl bg-white/5 border border-white/10 overflow-hidden">
              <div className="grid grid-cols-12 gap-3 px-6 py-4 bg-white/10 text-slate-300 text-sm uppercase tracking-wide font-bold">
                <div className="col-span-1">#</div>
                <div className="col-span-5">Banda</div>
                <div className="col-span-3">Participante</div>
                <div className="col-span-2 text-right">Puntos</div>
                <div className="col-span-1 text-right">🏆</div>
              </div>

              {rest.map((item) => (
                <div
                  key={`${item.email}-${item.posicion}`}
                  className="grid grid-cols-12 gap-3 px-6 py-4 border-t border-white/10 items-center text-xl"
                >
                  <div className="col-span-1 font-black text-slate-300">
                    {item.posicion}
                  </div>
                  <div className="col-span-5 font-bold truncate">
                    {item.banda || "Sin banda"}
                  </div>
                  <div className="col-span-3 text-slate-300 truncate">
                    {item.nombre}
                  </div>
                  <div className="col-span-2 text-right font-black text-3xl">
                    {item.puntos}
                  </div>
                  <div className="col-span-1 text-right text-slate-300 truncate">
                    {item.campeon || "-"}
                  </div>
                </div>
              ))}
            </section>

            <footer className="text-center text-slate-500 text-sm">
              Esta pantalla se actualiza automáticamente cada 60 segundos.
            </footer>
          </>
        )}
      </div>
    </div>
  );
}

function TermsScreen() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <header className="space-y-3">
          <a
            href="/"
            className="inline-flex rounded-xl border bg-white px-4 py-2 text-sm font-bold hover:bg-slate-100"
          >
            ← Volver a la polla
          </a>

          <h1 className="text-3xl md:text-5xl font-black tracking-tight">
            Términos y condiciones
          </h1>

          <p className="text-slate-600">Polla Mundialista El Toke</p>
        </header>

        <Card className="rounded-2xl shadow-sm">
          <CardContent className="p-6 md:p-8 space-y-8 leading-relaxed">
            <section>
              <h2 className="text-2xl font-black mb-3">
                1. ¿Qué es la Polla Mundialista El Toke?
              </h2>
              <p>
                La Polla Mundialista El Toke es una dinámica promocional y
                recreativa organizada por El Toke para sus clientes activos
                durante la temporada mundialista.
              </p>
              <p className="mt-3">
                La dinámica consiste en registrar una predicción sobre el
                desempeño de las selecciones en el Mundial, incluyendo
                posiciones de grupo, ganadores de rondas, campeón y tercer
                puesto.
              </p>
              <p className="mt-3 font-semibold">
                Esta actividad no es una apuesta, no implica pago adicional por
                participar y no entrega premios en dinero.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black mb-3">
                2. Quiénes pueden participar
              </h2>
              <p>
                Podrán participar únicamente clientes activos de El Toke que
                cumplan estas condiciones:
              </p>
              <ul className="list-disc pl-6 mt-3 space-y-2">
                <li>
                  Estar presentes en El Toke el día en que llenan la predicción.
                </li>
                <li>
                  Tener un ensayo programado o realizado ese mismo día.
                </li>
                <li>Registrar sus datos completos en el formulario oficial.</li>
                <li>
                  Realizar una sola predicción por banda o agrupación, salvo
                  autorización expresa de El Toke.
                </li>
                <li>
                  Completar la predicción antes de la fecha y hora límite
                  definida por El Toke.
                </li>
              </ul>
              <p className="mt-3">
                El Toke podrá verificar que el participante o banda haya tenido
                un ensayo activo el día del registro.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black mb-3">
                3. Beneficio por participar
              </h2>
              <p>
                Los participantes válidos recibirán{" "}
                <strong>30 minutos adicionales en su próximo ensayo</strong>,
                siempre que dicho próximo ensayo sea de mínimo{" "}
                <strong>dos horas</strong>.
              </p>
              <ul className="list-disc pl-6 mt-3 space-y-2">
                <li>
                  El beneficio aplica una sola vez por participante o banda
                  registrada.
                </li>
                <li>
                  No es acumulable con otros beneficios, promociones o
                  descuentos, salvo autorización de El Toke.
                </li>
                <li>No es canjeable por dinero.</li>
                <li>
                  No puede ser transferido a otra banda sin autorización de El
                  Toke.
                </li>
                <li>
                  Debe redimirse en un ensayo posterior de mínimo dos horas.
                </li>
                <li>
                  La disponibilidad del horario adicional estará sujeta a la
                  agenda y disponibilidad de salas de El Toke.
                </li>
                <li>
                  El Toke podrá establecer una fecha máxima de redención del
                  beneficio.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-black mb-3">
                4. Cómo funciona la predicción
              </h2>
              <p>La predicción incluye:</p>
              <ul className="list-disc pl-6 mt-3 space-y-2">
                <li>Posiciones de cada selección en su grupo.</li>
                <li>Ganadores de la ronda de 32.</li>
                <li>Ganadores de octavos.</li>
                <li>Ganadores de cuartos.</li>
                <li>Ganadores de semifinales.</li>
                <li>Campeón.</li>
                <li>Tercer puesto.</li>
              </ul>
              <p className="mt-3">
                Una vez registrada la predicción, el participante recibirá un
                correo de confirmación. Después de confirmar la predicción, esta
                no podrá modificarse, salvo autorización de El Toke por error
                técnico evidente.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black mb-3">
                5. Sobre los mejores terceros
              </h2>
              <p>
                Para simplificar la dinámica, esta polla no pide seleccionar
                mejores terceros.
              </p>
              <p className="mt-3">
                Por eso, cuando el bracket oficial del Mundial incluya un cruce
                contra un mejor tercero, en el bracket simplificado de El Toke
                el equipo correspondiente pasa directo a la siguiente ronda
                dentro de la dinámica.
              </p>
              <p className="mt-3">
                Estos pases directos hacen parte de las reglas internas de la
                Polla Mundialista El Toke y pueden sumar puntos según la tabla
                de puntuación.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black mb-3">
                6. Sistema de puntos
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full border border-slate-200 text-sm">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="border border-slate-200 p-3 text-left">
                        Acierto
                      </th>
                      <th className="border border-slate-200 p-3 text-right">
                        Puntos
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border p-3">
                        Posición exacta de una selección en fase de grupos
                      </td>
                      <td className="border p-3 text-right">5</td>
                    </tr>
                    <tr>
                      <td className="border p-3">
                        Ganador correcto en ronda de 32
                      </td>
                      <td className="border p-3 text-right">4</td>
                    </tr>
                    <tr>
                      <td className="border p-3">
                        Ganador correcto en octavos
                      </td>
                      <td className="border p-3 text-right">6</td>
                    </tr>
                    <tr>
                      <td className="border p-3">
                        Ganador correcto en cuartos
                      </td>
                      <td className="border p-3 text-right">10</td>
                    </tr>
                    <tr>
                      <td className="border p-3">
                        Ganador correcto en semifinales / finalista correcto
                      </td>
                      <td className="border p-3 text-right">15</td>
                    </tr>
                    <tr>
                      <td className="border p-3">Campeón correcto</td>
                      <td className="border p-3 text-right">30</td>
                    </tr>
                    <tr>
                      <td className="border p-3">Tercer puesto correcto</td>
                      <td className="border p-3 text-right">15</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-black mb-3">
                7. Actualización del ranking
              </h2>
              <p>
                El Toke actualizará el ranking de acuerdo con el avance real del
                Mundial y con los resultados que hayan sido marcados como
                cerrados dentro del sistema.
              </p>
              <p className="mt-3">
                El ranking podrá mostrarse en las instalaciones de El Toke,
                redes sociales, página web o canales digitales.
              </p>
              <p className="mt-3">
                El ranking podrá incluir nombre del participante, nombre de la
                banda y puntaje. No se publicarán correos electrónicos ni datos
                privados de contacto.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black mb-3">
                8. Criterios de desempate
              </h2>
              <p>
                En caso de empate en puntos, se aplicarán estos criterios, en
                este orden:
              </p>
              <ol className="list-decimal pl-6 mt-3 space-y-2">
                <li>Mayor cantidad de aciertos en campeón.</li>
                <li>Mayor cantidad de aciertos en tercer puesto.</li>
                <li>Mayor cantidad de finalistas correctos.</li>
                <li>Mayor cantidad de semifinalistas correctos.</li>
                <li>Mayor cantidad de aciertos en cuartos.</li>
                <li>Mayor cantidad de aciertos en octavos.</li>
                <li>
                  Mayor cantidad de posiciones exactas acertadas en fase de
                  grupos.
                </li>
                <li>Predicción registrada primero en el sistema.</li>
              </ol>
              <p className="mt-3">
                Si después de aplicar todos los criterios el empate continúa, El
                Toke podrá declarar empate o definir un mecanismo adicional de
                desempate recreativo.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black mb-3">
                9. Correos y comunicaciones
              </h2>
              <p>Al registrar su predicción, el participante acepta recibir:</p>
              <ul className="list-disc pl-6 mt-3 space-y-2">
                <li>Correo de confirmación de su predicción.</li>
                <li>
                  Correos informativos relacionados con actualizaciones
                  importantes de la dinámica.
                </li>
                <li>
                  Comunicaciones sobre cambios de puntaje, ranking o cierre de
                  etapas.
                </li>
              </ul>
              <p className="mt-3">
                El Toke no enviará correos innecesarios por cada partido
                individual, salvo que lo considere necesario para el desarrollo
                de la dinámica.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black mb-3">
                10. Errores, modificaciones o ajustes
              </h2>
              <p>
                El Toke podrá corregir errores técnicos, errores de digitación,
                fallas del sistema o inconsistencias evidentes en el registro de
                datos.
              </p>
              <p className="mt-3">
                También podrá ajustar el funcionamiento de la dinámica si se
                presentan cambios oficiales en el calendario, resultados,
                grupos, partidos, formato del Mundial o cualquier situación
                externa que afecte el desarrollo normal de la polla.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black mb-3">
                11. Uso responsable y carácter recreativo
              </h2>
              <p>
                Esta dinámica tiene carácter recreativo, promocional y de
                entretenimiento para clientes de El Toke.
              </p>
              <p className="mt-3 font-semibold">
                La participación no implica compra de boletos, apuestas, rifas,
                sorteos ni juegos de azar. El beneficio otorgado corresponde a
                tiempo adicional de ensayo bajo las condiciones descritas.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-black mb-3">
                12. Aceptación de términos
              </h2>
              <p>
                Al registrar la predicción, el participante declara que leyó,
                entendió y acepta estos términos y condiciones.
              </p>
              <p className="mt-3">
                También acepta que El Toke pueda usar el nombre de la banda,
                nombre del participante y puntaje dentro del ranking público de
                la dinámica.
              </p>
            </section>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function PredictionForm() {
  const [step, setStep] = useState(0);
  const [info, setInfo] = useState({ name: "", band: "", email: "" });

  const [rankings, setRankings] = useState(emptyRanking);
  const [r32Winners, setR32Winners] = useState({});
  const [r16Winners, setR16Winners] = useState({});
  const [qfWinners, setQfWinners] = useState({});
  const [sfWinners, setSfWinners] = useState({});
  const [champion, setChampion] = useState("");
  const [third, setThird] = useState("");

  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const seeds = useMemo(() => getSeeds(rankings), [rankings]);

  const r32Resolved = useMemo(() => {
    const winners = { ...r32Winners };

    r32.forEach((match) => {
      if (match.right === "BYE") {
        winners[match.id] = seedName(match.left, seeds);
      }
    });

    return winners;
  }, [r32Winners, seeds]);

  const r16Pairs = round16.map(([leftMatchId, rightMatchId], index) => ({
    id: `R16-${index + 1}`,
    left: r32Resolved[leftMatchId],
    right: r32Resolved[rightMatchId],
  }));

  const qfPairs = [
    {
      id: "QF-1",
      left: r16Winners["R16-1"],
      right: r16Winners["R16-2"],
    },
    {
      id: "QF-2",
      left: r16Winners["R16-3"],
      right: r16Winners["R16-4"],
    },
    {
      id: "QF-3",
      left: r16Winners["R16-5"],
      right: r16Winners["R16-6"],
    },
    {
      id: "QF-4",
      left: r16Winners["R16-7"],
      right: r16Winners["R16-8"],
    },
  ];

  const sfPairs = [
    {
      id: "SF-1",
      left: qfWinners["QF-1"],
      right: qfWinners["QF-2"],
    },
    {
      id: "SF-2",
      left: qfWinners["QF-3"],
      right: qfWinners["QF-4"],
    },
  ];

  const finalPair = {
    left: sfWinners["SF-1"],
    right: sfWinners["SF-2"],
  };

  const thirdPair = {
    left:
      sfPairs[0].left && sfPairs[0].right
        ? sfWinners["SF-1"] === sfPairs[0].left
          ? sfPairs[0].right
          : sfPairs[0].left
        : "",
    right:
      sfPairs[1].left && sfPairs[1].right
        ? sfWinners["SF-2"] === sfPairs[1].left
          ? sfPairs[1].right
          : sfPairs[1].left
        : "",
  };

  const groupErrors = useMemo(() => {
    return GROUP_KEYS.reduce((acc, groupKey) => {
      acc[groupKey] = getGroupError(rankings[groupKey]);
      return acc;
    }, {});
  }, [rankings]);

  const validGroups = GROUP_KEYS.every((groupKey) => {
    const values = Object.values(rankings[groupKey]);
    const uniqueValues = new Set(values);

    return (
      values.length === 4 &&
      uniqueValues.size === 4 &&
      ["1", "2", "3", "4"].every((position) => uniqueValues.has(position))
    );
  });

  const prediction = {
    info,
    rankings,
    bracket: {
      ronda32: r32Resolved,
      octavos: r16Winners,
      cuartos: qfWinners,
      semifinales: sfWinners,
      campeon: champion,
      tercerPuesto: third,
    },
    acceptedTerms,
    createdAt: new Date().toISOString(),
  };

  const emailPreview = buildEmailPreview(prediction, finalPair, thirdPair);

  const whatsappMessage = encodeURIComponent(
    `Hola El Toke, acabo de registrar mi predicción de la Polla Mundialista.

Nombre: ${info.name}
Banda: ${info.band}
Campeón: ${champion}`
  );

  const whatsappUrl = `https://wa.me/573015829287?text=${whatsappMessage}`;

  const screens = [
    "Datos",
    "Grupos",
    "Ronda 32",
    "Octavos",
    "Cuartos",
    "Semifinales",
    "Final",
    "Resumen",
  ];

  const isValidEmail = (email) => {
    return /\S+@\S+\.\S+/.test(email);
  };

  const missingR32 = r32.filter((match) => !r32Resolved[match.id]);
  const missingR16 = r16Pairs.filter((match) => !r16Winners[match.id]);
  const missingQF = qfPairs.filter((match) => !qfWinners[match.id]);
  const missingSF = sfPairs.filter((match) => !sfWinners[match.id]);

  const getStepError = (stepToValidate) => {
    if (stepToValidate === 0) {
      if (!info.name || !info.band || !info.email) {
        return "Completa nombre, banda y correo para continuar.";
      }

      if (!isValidEmail(info.email)) {
        return "Escribe un correo válido para recibir la confirmación.";
      }
    }

    if (stepToValidate === 1 && !validGroups) {
      return "Completa todos los puestos de todos los grupos antes de continuar.";
    }

    if (stepToValidate === 2 && missingR32.length > 0) {
      return "Falta elegir ganadores en la ronda de 32.";
    }

    if (stepToValidate === 3 && missingR16.length > 0) {
      return "Falta elegir ganadores en octavos.";
    }

    if (stepToValidate === 4 && missingQF.length > 0) {
      return "Falta elegir ganadores en cuartos.";
    }

    if (stepToValidate === 5 && missingSF.length > 0) {
      return "Falta elegir ganadores en semifinales.";
    }

    if (stepToValidate === 6 && (!champion || !third)) {
      return "Falta elegir campeón y tercer puesto.";
    }

    return "";
  };

  const canGoToStep = (targetStep) => {
    if (targetStep <= step) return true;

    for (let i = 0; i < targetStep; i++) {
      if (getStepError(i)) return false;
    }

    return true;
  };

  const goToStep = (targetStep) => {
    if (canGoToStep(targetStep)) {
      setStep(targetStep);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    for (let i = 0; i < targetStep; i++) {
      const error = getStepError(i);

      if (error) {
        alert(error);
        setStep(i);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
    }
  };

  const goNext = () => {
    const error = getStepError(step);

    if (error) {
      alert(error);
      return;
    }

    setStep(Math.min(step + 1, screens.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submitPrediction = async () => {
    const firstError = (() => {
      for (let i = 0; i <= 6; i++) {
        const error = getStepError(i);
        if (error) return { error, step: i };
      }
      return null;
    })();

    if (firstError) {
      alert(firstError.error);
      setStep(firstError.step);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (!acceptedTerms) {
      alert("Debes aceptar los términos y condiciones para registrar tu predicción.");
      return;
    }

    try {
      setIsSubmitting(true);
      setSubmitted(false);

      await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify(prediction),
      });

      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error(error);
      alert(
        "No pudimos registrar la predicción. Intenta de nuevo o escríbenos por WhatsApp."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight">
              Polla Mundialista El Toke
            </h1>
            <p className="text-slate-600 mt-2">
              Modo web: una pregunta tras otra, sin llenar mejores terceros.
            </p>
          </div>

          <div className="flex gap-3 items-center">
            <a
              href="/terminos"
              className="rounded-xl border bg-white px-4 py-2 text-sm font-bold hover:bg-slate-100"
            >
              Términos
            </a>

            <a
              href="/ranking"
              className="rounded-xl border bg-white px-4 py-2 text-sm font-bold hover:bg-slate-100"
            >
              Ver ranking
            </a>

            <div className="text-sm bg-white rounded-2xl shadow-sm border p-3">
              Paso {step + 1} de {screens.length}:{" "}
              <span className="font-bold">{screens[step]}</span>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
          {screens.map((screen, index) => (
            <button
              key={screen}
              onClick={() => goToStep(index)}
              className={`rounded-full px-3 py-2 text-center text-xs font-semibold transition ${
                index === step
                  ? "bg-slate-900 text-white"
                  : "bg-white border hover:bg-slate-100"
              }`}
            >
              {screen}
            </button>
          ))}
        </div>

        {getStepError(step) && step !== 7 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800 text-sm font-semibold">
            {getStepError(step)}
          </div>
        )}

        <motion.div
          key={step}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {step === 0 && (
            <Card className="rounded-2xl shadow-sm">
              <CardContent className="p-6 space-y-4">
                <h2 className="text-2xl font-bold">Datos del participante</h2>

                <div className="grid md:grid-cols-3 gap-4">
                  <Input
                    placeholder="Nombre"
                    value={info.name}
                    onChange={(event) =>
                      setInfo({ ...info, name: event.target.value })
                    }
                  />

                  <Input
                    placeholder="Banda"
                    value={info.band}
                    onChange={(event) =>
                      setInfo({ ...info, band: event.target.value })
                    }
                  />

                  <Input
                    placeholder="Correo para confirmación"
                    type="email"
                    value={info.email}
                    onChange={(event) =>
                      setInfo({ ...info, email: event.target.value })
                    }
                  />
                </div>

                <p className="text-sm text-slate-500">
                  La predicción se cerrará antes del primer partido. Después no
                  se puede modificar.
                </p>
              </CardContent>
            </Card>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <Card className="rounded-2xl shadow-sm">
                <CardContent className="p-4 text-sm text-slate-600">
                  Elige el puesto de cada selección. Si ya escogiste un puesto
                  dentro del grupo, ese número no vuelve a aparecer para los
                  demás equipos.
                </CardContent>
              </Card>

              <div className="grid md:grid-cols-3 gap-4">
                {GROUP_KEYS.map((groupKey) => (
                  <Card key={groupKey} className="rounded-2xl shadow-sm">
                    <CardContent className="p-4 space-y-3">
                      <h3 className="text-xl font-black">Grupo {groupKey}</h3>

                      {GROUPS[groupKey].map((team) => (
                        <div key={team} className="flex items-center gap-3">
                          <div className="flex-1 font-medium">{team}</div>

                          <GroupPositionSelect
                            groupKey={groupKey}
                            team={team}
                            rankings={rankings}
                            setRankings={setRankings}
                          />
                        </div>
                      ))}

                      {groupErrors[groupKey] && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">
                          {groupErrors[groupKey]}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <Card className="rounded-2xl border-emerald-200 bg-emerald-50 shadow-sm">
                <CardContent className="p-4 text-sm text-emerald-900">
                  Para simplificar la dinámica, no pedimos predicción de mejores
                  terceros. Por eso, cuando el bracket real tendría un cruce
                  contra un mejor tercero, el equipo que sí predijiste pasa
                  directo a octavos dentro del bracket El Toke. Esto evita
                  confusión y hace que todos jueguen con las mismas reglas.
                </CardContent>
              </Card>

              <div className="grid md:grid-cols-2 gap-4">
                {r32.map((match) => {
                  const left = seedName(match.left, seeds);
                  const right = seedName(match.right, seeds);

                  return (
                    <MatchPicker
                      key={match.id}
                      title={`${match.label} (${match.left}${
                        match.right !== "BYE" ? ` vs ${match.right}` : ""
                      })`}
                      left={left}
                      right={right}
                      value={r32Resolved[match.id]}
                      auto={match.right === "BYE"}
                      onPick={(team) =>
                        setR32Winners({
                          ...r32Winners,
                          [match.id]: team,
                        })
                      }
                    />
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="grid md:grid-cols-2 gap-4">
              {r16Pairs.map((match) => (
                <MatchPicker
                  key={match.id}
                  title={match.id}
                  {...match}
                  value={r16Winners[match.id]}
                  onPick={(team) =>
                    setR16Winners({
                      ...r16Winners,
                      [match.id]: team,
                    })
                  }
                />
              ))}
            </div>
          )}

          {step === 4 && (
            <div className="grid md:grid-cols-2 gap-4">
              {qfPairs.map((match) => (
                <MatchPicker
                  key={match.id}
                  title={match.id}
                  {...match}
                  value={qfWinners[match.id]}
                  onPick={(team) =>
                    setQfWinners({
                      ...qfWinners,
                      [match.id]: team,
                    })
                  }
                />
              ))}
            </div>
          )}

          {step === 5 && (
            <div className="grid md:grid-cols-2 gap-4">
              {sfPairs.map((match) => (
                <MatchPicker
                  key={match.id}
                  title={match.id}
                  {...match}
                  value={sfWinners[match.id]}
                  onPick={(team) =>
                    setSfWinners({
                      ...sfWinners,
                      [match.id]: team,
                    })
                  }
                />
              ))}
            </div>
          )}

          {step === 6 && (
            <div className="grid md:grid-cols-2 gap-4">
              <MatchPicker
                title="Final"
                left={finalPair.left}
                right={finalPair.right}
                value={champion}
                onPick={setChampion}
              />

              <MatchPicker
                title="Tercer puesto"
                left={thirdPair.left}
                right={thirdPair.right}
                value={third}
                onPick={setThird}
              />
            </div>
          )}

          {step === 7 && (
            <Card className="rounded-2xl shadow-sm">
              <CardContent className="p-6 space-y-6">
                {!submitted && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(event) =>
                          setAcceptedTerms(event.target.checked)
                        }
                        className="mt-1 h-5 w-5"
                      />
                      <span className="text-sm text-slate-700">
                        Acepto los{" "}
                        <a
                          href="/terminos"
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold text-emerald-700 underline"
                        >
                          términos y condiciones
                        </a>{" "}
                        de la Polla Mundialista El Toke. Entiendo que debo ser
                        cliente activo, estar en El Toke el día del registro y
                        tener un ensayo ese mismo día.
                      </span>
                    </label>
                  </div>
                )}

                {!submitted && (
                  <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-black text-emerald-900">
                        Último paso: confirma tu predicción
                      </h3>
                      <p className="text-emerald-800 text-sm mt-1">
                        Tu participación solo queda registrada cuando hagas clic
                        en este botón.
                      </p>
                    </div>

                    <Button
                      className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-6 py-3"
                      onClick={submitPrediction}
                      disabled={isSubmitting || !acceptedTerms}
                    >
                      {isSubmitting
                        ? "Registrando..."
                        : "Confirmar y registrar predicción"}
                    </Button>
                  </div>
                )}

                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-black">
                      Resumen de predicción
                    </h2>
                    <p className="text-slate-500 text-sm mt-1">
                      Revisa la información antes de confirmar.
                    </p>
                  </div>

                  {submitted && (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-emerald-700 text-sm font-semibold">
                      Predicción registrada. Enviamos la confirmación al correo
                      indicado.
                    </div>
                  )}
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div className="rounded-2xl border bg-slate-50 p-4">
                    <div className="text-xs uppercase tracking-wide text-slate-500 font-bold">
                      Participante
                    </div>
                    <div className="font-bold mt-1">
                      {info.name || "Sin nombre"}
                    </div>
                    <div className="text-slate-600">
                      {info.band || "Sin banda"}
                    </div>
                    <div className="text-slate-600">
                      {info.email || "Sin correo"}
                    </div>
                  </div>

                  <div className="rounded-2xl border bg-slate-50 p-4">
                    <div className="text-xs uppercase tracking-wide text-slate-500 font-bold">
                      Campeón
                    </div>
                    <div className="text-3xl font-black mt-1">
                      {champion || "Pendiente"}
                    </div>
                  </div>

                  <div className="rounded-2xl border bg-slate-50 p-4">
                    <div className="text-xs uppercase tracking-wide text-slate-500 font-bold">
                      Tercer puesto
                    </div>
                    <div className="text-3xl font-black mt-1">
                      {third || "Pendiente"}
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <Card className="rounded-2xl shadow-none">
                    <CardContent className="p-4">
                      <h3 className="font-black mb-3">Final</h3>
                      <div className="text-lg">
                        {finalPair.left || "Pendiente"}{" "}
                        <span className="text-slate-400">vs</span>{" "}
                        {finalPair.right || "Pendiente"}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-2xl shadow-none">
                    <CardContent className="p-4">
                      <h3 className="font-black mb-3">Tercer puesto</h3>
                      <div className="text-lg">
                        {thirdPair.left || "Pendiente"}{" "}
                        <span className="text-slate-400">vs</span>{" "}
                        {thirdPair.right || "Pendiente"}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card className="rounded-2xl border-slate-200 shadow-none">
                  <CardContent className="p-4 space-y-2">
                    <h3 className="font-black">Correo de confirmación</h3>
                    <p className="text-sm text-slate-500">
                      Vista previa del mensaje que recibirá el participante.
                    </p>
                    <div className="rounded-xl bg-slate-50 border p-4 whitespace-pre-line text-sm">
                      {emailPreview}
                    </div>
                  </CardContent>
                </Card>

                {submitted ? (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 space-y-4">
                    <div>
                      <h3 className="text-2xl font-black text-emerald-800">
                        ¡Predicción registrada!
                      </h3>
                      <p className="text-emerald-800 mt-2">
                        Tu predicción quedó guardada y enviamos una confirmación
                        al correo indicado. Revisa también spam o promociones si
                        no la ves en la bandeja principal.
                      </p>
                    </div>

                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex rounded-xl bg-emerald-700 px-4 py-3 font-bold text-white hover:bg-emerald-800"
                    >
                      Preguntar por WhatsApp a El Toke
                    </a>
                  </div>
                ) : (
                  <div className="flex flex-col md:flex-row gap-3">
                    <Button
                      className="rounded-xl"
                      onClick={submitPrediction}
                      disabled={isSubmitting || !acceptedTerms}
                    >
                      {isSubmitting
                        ? "Registrando..."
                        : "Confirmar y registrar predicción"}
                    </Button>

                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-900 hover:bg-slate-100"
                    >
                      Tengo una pregunta por WhatsApp
                    </a>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </motion.div>

        <div className="flex justify-between pt-4">
          <Button
            variant="outline"
            className="rounded-xl"
            disabled={step === 0}
            onClick={() => {
              setStep(step - 1);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            Atrás
          </Button>

          {step < screens.length - 1 && (
            <Button className="rounded-xl" onClick={goNext}>
              {getStepError(step) ? "Completa este paso" : "Siguiente"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const path = window.location.pathname.toLowerCase();

  if (path.includes("ranking")) {
    return <RankingScreen />;
  }

  if (path.includes("terminos")) {
    return <TermsScreen />;
  }

  return <PredictionForm />;
}