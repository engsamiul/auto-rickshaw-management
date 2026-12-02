using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AutoRickshawGarage.Api.Models;

public class Expense
{
    public int Id { get; set; }

    [Column(TypeName = "date")]
    public DateTime ExpenseDate { get; set; }

    [Required, MaxLength(50)]
    public string Category { get; set; } = string.Empty; // e.g. Repair, Fuel, Spare Parts, Insurance

    [MaxLength(500)]
    public string? Description { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }

    public int VehicleId { get; set; } 
    public Vehicle? Vehicle { get; set; } 
}