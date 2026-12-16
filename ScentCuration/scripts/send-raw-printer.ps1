param(
  [Parameter(Mandatory = $true)][string]$PrinterName,
  [Parameter(Mandatory = $true)][string]$FilePath,
  [int]$BaudRate = 19200
)

$ErrorActionPreference = 'Stop'

# Direct Serial COM port mode (e.g. COM3, COM4, COM3:)
if ($PrinterName -match '^(COM\d+):?$') {
  $portName = $Matches[1].ToUpper()
  $bytes = [System.IO.File]::ReadAllBytes($FilePath)
  $serial = New-Object System.IO.Ports.SerialPort $portName, $BaudRate, ([System.IO.Ports.Parity]::None), 8, ([System.IO.Ports.StopBits]::One)
  $serial.WriteTimeout = 15000
  $serial.Handshake = [System.IO.Ports.Handshake]::None
  $serial.DtrEnable = $true
  $serial.RtsEnable = $true
  $serial.Open()
  try {
    $offset = 0
    $chunk = 4096
    while ($offset -lt $bytes.Length) {
      $len = [Math]::Min($chunk, $bytes.Length - $offset)
      $serial.Write($bytes, $offset, $len)
      $offset += $len
    }
    $serial.BaseStream.Flush()
    Start-Sleep -Milliseconds 150
  } finally {
    if ($serial.IsOpen) { $serial.Close() }
    $serial.Dispose()
  }
  Write-Output "RAW_COM_OK:$portName"
  exit 0
}

$code = @"
using System;
using System.IO;
using System.Runtime.InteropServices;

public class RawPrinterHelper {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public class DOCINFOA {
        [MarshalAs(UnmanagedType.LPWStr)] public string pDocName;
        [MarshalAs(UnmanagedType.LPWStr)] public string pOutputFile;
        [MarshalAs(UnmanagedType.LPWStr)] public string pDataType;
    }

    [DllImport("winspool.Drv", EntryPoint = "OpenPrinterW", SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
    public static extern bool OpenPrinter(string szPrinter, out IntPtr hPrinter, IntPtr pd);

    [DllImport("winspool.Drv", EntryPoint = "ClosePrinter", SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
    public static extern bool ClosePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "StartDocPrinterW", SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
    public static extern bool StartDocPrinter(IntPtr hPrinter, int level, [In, MarshalAs(UnmanagedType.LPStruct)] DOCINFOA di);

    [DllImport("winspool.Drv", EntryPoint = "EndDocPrinter", SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
    public static extern bool EndDocPrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "StartPagePrinter", SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
    public static extern bool StartPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "EndPagePrinter", SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
    public static extern bool EndPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "WritePrinter", SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
    public static extern bool WritePrinter(IntPtr hPrinter, IntPtr pBytes, int dwCount, out int dwWritten);

    public static void SendFile(string printerName, string filePath) {
        byte[] bytes = File.ReadAllBytes(filePath);
        IntPtr hPrinter;
        if (!OpenPrinter(printerName, out hPrinter, IntPtr.Zero)) {
            throw new Exception("OpenPrinter failed (" + Marshal.GetLastWin32Error() + ") for " + printerName);
        }
        try {
            DOCINFOA di = new DOCINFOA();
            di.pDocName = "ScentCuration ESC/POS Receipt";
            di.pDataType = "RAW";
            if (!StartDocPrinter(hPrinter, 1, di)) {
                throw new Exception("StartDocPrinter failed (" + Marshal.GetLastWin32Error() + ")");
            }
            try {
                if (!StartPagePrinter(hPrinter)) {
                    throw new Exception("StartPagePrinter failed (" + Marshal.GetLastWin32Error() + ")");
                }
                IntPtr unmanaged = Marshal.AllocCoTaskMem(bytes.Length);
                try {
                    Marshal.Copy(bytes, 0, unmanaged, bytes.Length);
                    int written = 0;
                    if (!WritePrinter(hPrinter, unmanaged, bytes.Length, out written)) {
                        throw new Exception("WritePrinter failed (" + Marshal.GetLastWin32Error() + ")");
                    }
                } finally {
                    Marshal.FreeCoTaskMem(unmanaged);
                    EndPagePrinter(hPrinter);
                }
            } finally {
                EndDocPrinter(hPrinter);
            }
        } finally {
            ClosePrinter(hPrinter);
        }
    }
}
"@

Add-Type -TypeDefinition $code -Language CSharp
[RawPrinterHelper]::SendFile($PrinterName, $FilePath)
Write-Output "RAW_PRINT_OK:$PrinterName"
