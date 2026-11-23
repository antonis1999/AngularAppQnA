namespace AngularAppQnA.Server.Models
{
    public class msc_Thematologia_Theoria
    {
        public int Id { get; set; }
        public int DetId { get; set; }
        public int SortOrder { get; set; }
        public string? Header { get; set; }
        public string? Details { get; set; }
        public string? Username { get; set; }
        public DateTime? CreateDate { get; set; }
    }
}
