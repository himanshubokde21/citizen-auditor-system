import { motion } from "framer-motion";
import { Link as LinkIcon, Box, CheckCircle } from "lucide-react";
import { Report } from "@shared/schema";

export function BlockchainVisualizer({ reports }: { reports: Report[] }) {
  const chain = [...reports].sort((a, b) => (a.id > b.id ? 1 : -1));

  if (reports.length === 0) {
    return (
      <div className="p-8 text-center border-2 border-dashed border-border rounded-xl bg-muted/30">
        <Box className="w-12 h-12 mx-auto text-muted-foreground mb-3 opacity-50" />
        <h3 className="text-lg font-medium text-muted-foreground">The chain is currently empty</h3>
        <p className="text-sm text-muted-foreground/80 mt-1">Submit the first report to start the blockchain.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-6">
      <div className="flex items-start gap-4 min-w-max px-2">
        {chain.map((block, index) => (
          <div key={block.id} className="flex items-center gap-2">
            {/* Link Connector */}
            {index > 0 && (
              <motion.div 
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "auto", opacity: 1 }}
                className="text-primary/40"
              >
                <LinkIcon className="w-6 h-6" />
              </motion.div>
            )}

            {/* Block Card */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: index * 0.1 }}
              className="w-72 bg-card rounded-lg border border-border shadow-sm p-4 relative group hover:shadow-md hover:border-primary/50 transition-all"
            >
              <div className="absolute -top-3 -right-3 bg-card p-1 rounded-full shadow-sm border border-border opacity-0 group-hover:opacity-100 transition-opacity">
                <CheckCircle className="w-5 h-5 text-emerald-500" />
              </div>

              <div className="flex items-center justify-between mb-3 border-b border-border pb-2">
                <span className="font-mono text-xs text-orange-600 dark:text-orange-400 font-bold">
                  Block #{block.id.length > 8 ? `${block.id.slice(0, 8)}...` : block.id}
                </span>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-mono uppercase font-semibold">
                  Verified
                </span>
              </div>

              <div className="space-y-2">
                <div className="bg-muted/60 p-3 rounded border border-border/50">
                  <p className="text-xs font-bold text-foreground mb-1">{block.complaintType}</p>
                  <p className="text-[10px] text-muted-foreground">{block.area}</p>
                </div>

                <div className="pt-2">
                  <p className="text-[10px] text-muted-foreground italic line-clamp-2">
                    {block.aiSummary || block.description}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        ))}
      </div>
    </div>
  );
}
