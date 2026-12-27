using Microsoft.Xrm.Sdk;
using System;
using System.Text;

namespace OutboxPlugin
{
    /// <summary>
    /// Registered on Contact Update, PostOperation (stage 40), synchronous.
    /// Writes one srs_outbox row in the same database transaction as the contact update.
    /// If anything after this throws, Dataverse rolls back both the contact change and the outbox row.
    /// Test hook: a job title containing FAIL-AFTER-OUTBOX makes the plug-in throw after the write,
    /// so the rollback can be seen. Only for the UC12 demo; remove it in real use.
    /// </summary>
    public class OutboxWriter : PluginBase
    {
        public const int StatusPending = 105770000;
        public const string FailFlag = "FAIL-AFTER-OUTBOX";

        public OutboxWriter(string unsecureConfiguration, string secureConfiguration)
            : base(typeof(OutboxWriter))
        {
        }

        protected override void ExecuteDataversePlugin(ILocalPluginContext localPluginContext)
        {
            if (localPluginContext == null) throw new ArgumentNullException(nameof(localPluginContext));
            var context = localPluginContext.PluginExecutionContext;
            if (!(context.InputParameters.Contains("Target") && context.InputParameters["Target"] is Entity target)) return;
            if (target.LogicalName != "contact") return;

            var messageId = Guid.NewGuid().ToString();
            var payload = BuildPayload(messageId, target, context);

            var outbox = new Entity("srs_outbox");
            outbox["srs_messageid"] = messageId;
            outbox["srs_entity"] = target.LogicalName;
            outbox["srs_recordid"] = target.Id.ToString();
            outbox["srs_payload"] = payload;
            outbox["srs_status"] = new OptionSetValue(StatusPending);
            outbox["srs_attempts"] = 0;
            localPluginContext.PluginUserService.Create(outbox);
            localPluginContext.Trace($"Outbox row written for contact {target.Id}, message {messageId}");

            var jobTitle = target.GetAttributeValue<string>("jobtitle");
            if (jobTitle != null && jobTitle.Contains(FailFlag))
            {
                throw new InvalidPluginExecutionException("UC12 test: forced failure after the outbox write. The contact change and the outbox row should both roll back.");
            }
        }

        private static string BuildPayload(string messageId, Entity target, IPluginExecutionContext context)
        {
            var sb = new StringBuilder();
            sb.Append("{\"messageId\":\"").Append(messageId).Append("\",");
            sb.Append("\"event\":\"contact.updated\",");
            sb.Append("\"recordId\":\"").Append(target.Id).Append("\",");
            sb.Append("\"correlationId\":\"").Append(context.CorrelationId).Append("\",");
            sb.Append("\"changed\":{");
            var first = true;
            foreach (var attr in target.Attributes)
            {
                if (attr.Key == "contactid" || attr.Key == "modifiedon" || attr.Key == "modifiedby" || attr.Key == "modifiedonbehalfby") continue;
                var value = attr.Value;
                string text;
                if (value == null) text = "null";
                else if (value is string s) text = Quote(s);
                else if (value is OptionSetValue o) text = o.Value.ToString();
                else if (value is EntityReference r) text = Quote(r.LogicalName + ":" + r.Id);
                else if (value is bool b) text = b ? "true" : "false";
                else if (value is DateTime d) text = Quote(d.ToUniversalTime().ToString("o"));
                else if (value is Money m) text = m.Value.ToString(System.Globalization.CultureInfo.InvariantCulture);
                else if (value is int || value is decimal || value is double) text = Convert.ToString(value, System.Globalization.CultureInfo.InvariantCulture);
                else text = Quote(value.ToString());
                if (!first) sb.Append(',');
                sb.Append(Quote(attr.Key)).Append(':').Append(text);
                first = false;
            }
            sb.Append("}}");
            return sb.ToString();
        }

        private static string Quote(string s)
        {
            var sb = new StringBuilder("\"");
            foreach (var c in s)
            {
                switch (c)
                {
                    case '"': sb.Append("\\\""); break;
                    case '\\': sb.Append("\\\\"); break;
                    case '\n': sb.Append("\\n"); break;
                    case '\r': sb.Append("\\r"); break;
                    case '\t': sb.Append("\\t"); break;
                    default:
                        if (c < 0x20) sb.Append("\\u").Append(((int)c).ToString("x4"));
                        else sb.Append(c);
                        break;
                }
            }
            return sb.Append('"').ToString();
        }
    }
}
