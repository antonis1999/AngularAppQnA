namespace AngularAppQnA.Server.Models
{
    public class msc_SectionThematologia
    {
        public int SectionId { get; set; }
        public int ThematologiaId { get; set; }
        [System.Text.Json.Serialization.JsonIgnore]
        public msc_Thematologia? Thematologia { get; set; }
    }
}
