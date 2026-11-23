using Microsoft.EntityFrameworkCore;

namespace AngularAppQnA.Server.Models
{
    [Keyless]
    public class GetEmployeesResult
    {
        public int EmployeeId { get; set; }
        public string? Surname { get; set; }
        public string? Name { get; set; }
        public string? Email { get; set; }
        public string? Descr { get; set; }
        public int? StoreId { get; set; }
        public string? Subpart { get; set; }
    }
}