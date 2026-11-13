import { toast } from "sonner";

/** Las acciones de guardado se activan cuando se conecte la base de datos de la liga. */
export function notifyPending(action = "Esta acción") {
  toast.info(`${action} quedará disponible al conectar la base de datos.`);
}
