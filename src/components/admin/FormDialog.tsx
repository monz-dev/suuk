import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { notifyPending } from "@/lib/pending";

export type Field =
  | { name: string; label: string; type: "text" | "number" | "date" | "time"; placeholder?: string; half?: boolean }
  | { name: string; label: string; type: "select"; options: { value: string; label: string }[]; half?: boolean };

export function FormDialog({ triggerLabel, title, description, fields }: { triggerLabel: string; title: string; description?: string; fields: Field[] }) {
  const [open, setOpen] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    notifyPending(`Guardar "${title}"`);
    setOpen(false);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="orange">
          <Plus /> {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-bold uppercase text-navy">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={submit} className="grid grid-cols-2 gap-4">
          {fields.map((f) => (
            <div key={f.name} className={f.half ? "col-span-2 space-y-1.5 sm:col-span-1" : "col-span-2 space-y-1.5"}>
              <Label htmlFor={f.name}>{f.label}</Label>
              {f.type === "select" ? (
                <Select name={f.name}>
                  <SelectTrigger id={f.name}>
                    <SelectValue placeholder="Seleccionar" />
                  </SelectTrigger>
                  <SelectContent>
                    {f.options.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input id={f.name} name={f.name} type={f.type} placeholder={f.placeholder} />
              )}
            </div>
          ))}
          <DialogFooter className="col-span-2 mt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit">Guardar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
