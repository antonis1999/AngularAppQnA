using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AngularAppQnA.Server.Models
{
    [Table("Timetable_Users")]
    public class Timetable_Users
    {
        [Key]
        public int ID_EMP { get; set; }

        public string? email { get; set; }

        public string? SURNAME { get; set; }

        public string? NAME { get; set; }

        public string? DESCR { get; set; }

        public int? Storeid { get; set; }

        public string? subpart { get; set; }

        public bool? IsEnabled { get; set; }
    }
}